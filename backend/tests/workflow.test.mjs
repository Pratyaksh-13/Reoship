import assert from "node:assert/strict";
import { after, before, describe, it } from "node:test";
import { openDatabase, runMigrations } from "../src/db.mjs";
import { seedDatabase } from "../src/seed.mjs";
import { createAppServer } from "../src/server.mjs";

let db;
let server;
let baseUrl;

async function api(path, { method = "GET", body, token } = {}) {
  const headers = { "Content-Type": "application/json" };
  if (token) headers.Authorization = `Bearer ${token}`;
  const res = await fetch(`${baseUrl}${path}`, {
    method,
    headers,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });
  const data = await res.json();
  return { status: res.status, data };
}

before(async () => {
  db = openDatabase(":memory:");
  runMigrations(db);
  seedDatabase(db);
  server = createAppServer(db);
  await new Promise((resolve) => server.listen(0, resolve));
  const addr = server.address();
  baseUrl = `http://127.0.0.1:${addr.port}`;
});

after(async () => {
  await new Promise((resolve) => server.close(resolve));
  db.close();
});

describe("Reoship 9-stage backend workflow", () => {
  it("rejects unauthenticated requisition access", async () => {
    const res = await api("/api/requisitions");
    assert.equal(res.status, 401);
  });

  it("completes the full REQUEST -> DELIVER workflow with RBAC and DB persistence", async () => {
    const buyerLogin = await api("/api/auth/login", {
      method: "POST",
      body: { email: "buyer@reoship.com", password: "reoship-buyer-123" },
    });
    assert.equal(buyerLogin.status, 200);
    const buyerToken = buyerLogin.data.token;

    const supplierLogin = await api("/api/auth/login", {
      method: "POST",
      body: { email: "supplier@harborline.com", password: "reoship-supplier-123" },
    });
    assert.equal(supplierLogin.status, 200);
    const supplierToken = supplierLogin.data.token;

    // 1. REQUEST (with CSV BOM attachment)
    const csvContent = Buffer.from(
      "part_number,description,quantity,unit\nIMPA-590812,Hydraulic filter kit,12,pcs\nIMPA-331044,Deck safety harnesses,8,pcs",
      "utf8",
    ).toString("base64");

    const createRes = await api("/api/requisitions", {
      method: "POST",
      token: buyerToken,
      body: {
        vesselName: "MV Ocean Crest",
        destinationPort: "Singapore",
        eta: "2026-12-20T18:00",
        requiredDeliveryDate: "2026-12-20",
        rawPrompt: "Urgent deck & hydraulic spares before departure",
        sourceMode: "bom",
        attachment: {
          filename: "BOM.csv",
          mimeType: "text/csv",
          contentBase64: csvContent,
        },
      },
    });
    assert.equal(createRes.status, 201);
    const reqId = createRes.data.requisition.id;
    assert.equal(createRes.data.requisition.stage, "REQUEST");
    assert.equal(createRes.data.requisition.items.length, 2);
    assert.equal(createRes.data.requisition.attachments.length, 1);

    // Cannot skip directly to MATCH
    const skipRes = await api(`/api/requisitions/${reqId}/match`, {
      method: "POST",
      token: buyerToken,
    });
    assert.equal(skipRes.status, 409);

    // 2. VERIFY
    const verifyRes = await api(`/api/requisitions/${reqId}/verify`, {
      method: "POST",
      token: buyerToken,
    });
    assert.equal(verifyRes.status, 200);
    assert.equal(verifyRes.data.passed, true);
    assert.equal(verifyRes.data.requisition.stage, "VERIFY");

    // 3. MATCH
    const matchRes = await api(`/api/requisitions/${reqId}/match`, {
      method: "POST",
      token: buyerToken,
    });
    assert.equal(matchRes.status, 200);
    assert.equal(matchRes.data.requisition.stage, "MATCH");
    assert.ok(matchRes.data.requisition.rfqs.length >= 2);

    // RBAC: buyer cannot submit supplier quotation
    const forbiddenQuote = await api(`/api/requisitions/${reqId}/quotes`, {
      method: "POST",
      token: buyerToken,
      body: { supplierId: 1, unitPriceTotal: 4000, shippingCost: 280, leadTimeDays: 1 },
    });
    assert.equal(forbiddenQuote.status, 403);

    // 4. COMPARE (supplier submits quotation)
    const quoteRes = await api(`/api/requisitions/${reqId}/quotes`, {
      method: "POST",
      token: supplierToken,
      body: {
        unitPriceTotal: 4000,
        shippingCost: 280,
        leadTimeDays: 1,
        availabilityStatus: "In stock at Singapore",
      },
    });
    assert.equal(quoteRes.status, 201);
    assert.equal(quoteRes.data.requisition.stage, "COMPARE");
    const quoteId = quoteRes.data.requisition.quotes[0].id;

    // 5. APPROVE (RBAC: supplier cannot approve)
    const forbiddenApprove = await api(`/api/requisitions/${reqId}/approve`, {
      method: "POST",
      token: supplierToken,
      body: { quoteId },
    });
    assert.equal(forbiddenApprove.status, 403);

    const approveRes = await api(`/api/requisitions/${reqId}/approve`, {
      method: "POST",
      token: buyerToken,
      body: { quoteId },
    });
    assert.equal(approveRes.status, 200);
    assert.equal(approveRes.data.requisition.stage, "APPROVE");

    // 6. PAY (initiate + tamper check + valid verify)
    const payInit = await api(`/api/requisitions/${reqId}/pay/initiate`, {
      method: "POST",
      token: buyerToken,
    });
    assert.equal(payInit.status, 200);
    assert.equal(payInit.data.amountCents, 428000);

    const badPayVerify = await api(`/api/requisitions/${reqId}/pay/verify`, {
      method: "POST",
      token: buyerToken,
      body: { paymentId: payInit.data.paymentId, signature: "0000deadbeef" },
    });
    assert.equal(badPayVerify.status, 402);

    const payVerify = await api(`/api/requisitions/${reqId}/pay/verify`, {
      method: "POST",
      token: buyerToken,
      body: { paymentId: payInit.data.paymentId, signature: payInit.data.signature },
    });
    assert.equal(payVerify.status, 200);
    assert.equal(payVerify.data.requisition.stage, "PAY");
    assert.equal(payVerify.data.requisition.payment_status, "verified");

    // 7. CHECK (fail first, then pass)
    const failCheck = await api(`/api/requisitions/${reqId}/check`, {
      method: "POST",
      token: supplierToken,
      body: { packingListOk: true, certificatesOk: false, quantityOk: true },
    });
    assert.equal(failCheck.status, 422);

    const passCheck = await api(`/api/requisitions/${reqId}/check`, {
      method: "POST",
      token: supplierToken,
      body: { packingListOk: true, certificatesOk: true, quantityOk: true, notes: "4 sealed crates" },
    });
    assert.equal(passCheck.status, 200);
    assert.equal(passCheck.data.requisition.stage, "CHECK");

    // 8. SHIP
    const shipRes = await api(`/api/requisitions/${reqId}/ship`, {
      method: "POST",
      token: supplierToken,
      body: { carrier: "HarborLine Launch", status: "launch_en_route" },
    });
    assert.equal(shipRes.status, 200);
    assert.equal(shipRes.data.requisition.stage, "SHIP");
    assert.ok(shipRes.data.requisition.shipment.tracking_number);

    // 9. DELIVER
    const deliverRes = await api(`/api/requisitions/${reqId}/deliver`, {
      method: "POST",
      token: buyerToken,
      body: { signedBy: "Chief Officer R. Nair", notes: "Received in good condition" },
    });
    assert.equal(deliverRes.status, 200);
    assert.equal(deliverRes.data.requisition.stage, "DELIVER");
    assert.equal(deliverRes.data.requisition.shipment.pod_signed_by, "Chief Officer R. Nair");
    assert.ok(deliverRes.data.requisition.activities.length >= 9);
  });

  it("persists waitlist leads without creating product accounts or granting access", async () => {
    const res = await api("/api/waitlist", {
      method: "POST",
      body: {
        name: "Alex Morgan",
        email: "alex@ocean.com",
        company: "Ocean Supply",
        role: "Buyer",
        mainPort: "Rotterdam",
      },
    });
    assert.equal(res.status, 201);
    assert.equal(res.data.status, "saved");

    // Waitlisted user cannot log in
    const waitlistLogin = await api("/api/auth/login", {
      method: "POST",
      body: { email: "alex@ocean.com", password: "any-password" },
    });
    assert.equal(waitlistLogin.status, 401);

    // Self-registered user is pending approval and blocked from login
    const reg = await api("/api/auth/register", {
      method: "POST",
      body: {
        name: "Pending User",
        email: "pending@ocean.com",
        company: "Pending Co",
        password: "strong-password-123",
        role: "buyer",
      },
    });
    assert.equal(reg.status, 202);
    assert.equal(reg.data.status, "pending_approval");
    assert.equal(reg.data.token, undefined);

    const pendingLogin = await api("/api/auth/login", {
      method: "POST",
      body: { email: "pending@ocean.com", password: "strong-password-123" },
    });
    assert.equal(pendingLogin.status, 403);
    assert.equal(pendingLogin.data.code, "ACCESS_PENDING");
  });
});
