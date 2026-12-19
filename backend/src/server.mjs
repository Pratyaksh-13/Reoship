import http from "node:http";
import { fetchPlmBom, getPlmStatus } from "./adapters/plm.mjs";
import {
  createSession,
  getUserFromRequest,
  hashPassword,
  revokeSession,
  verifyPassword,
} from "./auth.mjs";
import { openDatabase, runMigrations } from "./db.mjs";
import { seedDatabase } from "./seed.mjs";
import {
  approveQuotation,
  confirmDelivery,
  createRequisition,
  dispatchShipment,
  getRequisitionDetail,
  initiateRequisitionPayment,
  matchSuppliers,
  recordQualityCheck,
  submitQuotation,
  verifyRequisition,
  verifyRequisitionPayment,
} from "./workflow.mjs";

function sendJson(res, statusCode, data, extraHeaders = {}) {
  res.writeHead(statusCode, {
    "Content-Type": "application/json; charset=utf-8",
    "Access-Control-Allow-Origin": process.env.FRONTEND_ORIGIN || "http://localhost:3000",
    "Access-Control-Allow-Credentials": "true",
    "Access-Control-Allow-Headers": "Content-Type, Authorization",
    "Access-Control-Allow-Methods": "GET, POST, PATCH, OPTIONS",
    ...extraHeaders,
  });
  res.end(JSON.stringify(data));
}

async function readJsonBody(req) {
  const chunks = [];
  let total = 0;
  for await (const chunk of req) {
    total += chunk.length;
    if (total > 8 * 1024 * 1024) {
      throw Object.assign(new Error("Request payload too large."), { statusCode: 413 });
    }
    chunks.push(chunk);
  }
  const raw = Buffer.concat(chunks).toString("utf8").trim();
  if (!raw) return {};
  try {
    return JSON.parse(raw);
  } catch {
    throw Object.assign(new Error("Invalid JSON body."), { statusCode: 400 });
  }
}

function requireAuth(user) {
  if (!user) throw Object.assign(new Error("Authentication required."), { statusCode: 401 });
  if (!user.approved) {
    throw Object.assign(
      new Error("Your account is pending approval. Only approved users can access the workspace."),
      { statusCode: 403, code: "ACCESS_PENDING" },
    );
  }
  return user;
}

function requireRole(user, roles) {
  requireAuth(user);
  if (!roles.includes(user.role)) {
    throw Object.assign(new Error(`Role '${user.role}' is not permitted for this action.`), {
      statusCode: 403,
    });
  }
}

export function createAppServer(db) {
  return http.createServer(async (req, res) => {
    if (req.method === "OPTIONS") {
      sendJson(res, 204, {});
      return;
    }

    const url = new URL(req.url || "/", "http://localhost");
    const pathname = url.pathname;
    const method = req.method || "GET";

    try {
      const user = getUserFromRequest(db, req);

      if (method === "GET" && pathname === "/api/health") {
        sendJson(res, 200, { ok: true, service: "reoship-backend", plm: getPlmStatus() });
        return;
      }

      // Auth endpoints
      if (method === "POST" && pathname === "/api/auth/register") {
        const body = await readJsonBody(req);
        const email = String(body.email || "").trim().toLowerCase();
        const name = String(body.name || "").trim();
        const company = String(body.company || "").trim();
        const password = String(body.password || "");
        const role = ["buyer", "supplier"].includes(body.role) ? body.role : "buyer";

        if (!email || !name || !company || password.length < 6) {
          throw Object.assign(
            new Error("Name, email, company, and a password (min 6 chars) are required."),
            { statusCode: 400 },
          );
        }
        const existing = db.prepare("SELECT id FROM users WHERE email = ?").get(email);
        if (existing) {
          throw Object.assign(new Error("An account with this email already exists."), {
            statusCode: 409,
          });
        }
        const result = db
          .prepare(
            "INSERT INTO users (email, name, company, role, password_hash, approved) VALUES (?, ?, ?, ?, ?, 0)",
          )
          .run(email, name, company, role, hashPassword(password));
        const userId = Number(result.lastInsertRowid);
        if (role === "supplier") {
          db.prepare(
            "INSERT INTO suppliers (user_id, name, ports_json, categories_json) VALUES (?, ?, ?, ?)",
          ).run(userId, company, JSON.stringify(["Singapore", "Rotterdam"]), JSON.stringify(["general"]));
        }
        sendJson(res, 202, {
          status: "pending_approval",
          message: "Access pending approval. You will be able to sign in once access is granted.",
        });
        return;
      }

      if (method === "POST" && pathname === "/api/auth/login") {
        const body = await readJsonBody(req);
        const email = String(body.email || "").trim().toLowerCase();
        const password = String(body.password || "");
        const row = db.prepare("SELECT * FROM users WHERE email = ?").get(email);
        if (!row || !verifyPassword(password, row.password_hash)) {
          throw Object.assign(new Error("Invalid email or password."), { statusCode: 401 });
        }
        if (!row.approved) {
          throw Object.assign(
            new Error(
              "Your account is pending approval. Only approved users can access the workspace.",
            ),
            { statusCode: 403, code: "ACCESS_PENDING" },
          );
        }
        const session = createSession(db, row.id);
        sendJson(
          res,
          200,
          {
            user: {
              id: row.id,
              email: row.email,
              name: row.name,
              company: row.company,
              role: row.role,
              approved: true,
            },
            token: session.token,
          },
          {
            "Set-Cookie": `reoship_session=${encodeURIComponent(session.token)}; Path=/; HttpOnly; SameSite=Lax`,
          },
        );
        return;
      }

      if (method === "POST" && pathname === "/api/auth/logout") {
        revokeSession(db, req);
        sendJson(
          res,
          200,
          { ok: true },
          { "Set-Cookie": "reoship_session=; Path=/; Max-Age=0; HttpOnly; SameSite=Lax" },
        );
        return;
      }

      if (method === "GET" && pathname === "/api/auth/me") {
        sendJson(res, 200, { user });
        return;
      }

      // Waitlist persistence
      if (method === "POST" && pathname === "/api/waitlist") {
        const body = await readJsonBody(req);
        const email = String(body.email || "").trim();
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
          throw Object.assign(new Error("Enter a valid work email address."), {
            statusCode: 400,
          });
        }
        const name = String(body.name || "").trim() || email.split("@")[0];
        const company = String(body.company || "").trim() || "Waitlist Lead";
        const role = String(body.role || "").trim() || "Other";
        const resInsert = db
          .prepare(
            "INSERT INTO waitlist_leads (name, email, company, phone, role, main_port, needs) VALUES (?, ?, ?, ?, ?, ?, ?)",
          )
          .run(
            name,
            email,
            company,
            String(body.phone || "").trim(),
            role,
            String(body.mainPort || "").trim(),
            String(body.needs || "").trim(),
          );
        sendJson(res, 201, { id: Number(resInsert.lastInsertRowid), status: "saved" });
        return;
      }

      // PLM import adapter
      if (method === "POST" && pathname === "/api/plm/import") {
        requireRole(user, ["buyer", "admin"]);
        const body = await readJsonBody(req);
        const data = await fetchPlmBom({
          assemblyId: body.assemblyId,
          useSandboxSample: Boolean(body.useSandboxSample),
        });
        sendJson(res, 200, data);
        return;
      }

      // Suppliers & notifications
      if (method === "GET" && pathname === "/api/suppliers") {
        const rows = db.prepare("SELECT * FROM suppliers ORDER BY rating DESC").all();
        sendJson(res, 200, {
          suppliers: rows.map((r) => ({
            ...r,
            ports: JSON.parse(r.ports_json || "[]"),
            categories: JSON.parse(r.categories_json || "[]"),
          })),
        });
        return;
      }

      if (method === "GET" && pathname === "/api/notifications") {
        requireAuth(user);
        const rows = db
          .prepare("SELECT * FROM notifications WHERE user_id = ? ORDER BY id DESC LIMIT 30")
          .all(user.id);
        sendJson(res, 200, { notifications: rows });
        return;
      }

      // Public summary for WorkflowDemo live status sync
      if (method === "GET" && pathname === "/api/requisitions/latest-summary") {
        const latest = db
          .prepare(
            "SELECT id, reference_code, vessel_name, destination_port, stage, status_detail, updated_at FROM requisitions ORDER BY id DESC LIMIT 1",
          )
          .get();
        sendJson(res, 200, { latest: latest || null });
        return;
      }

      // Requisitions CRUD & 9-stage transitions
      if (method === "GET" && pathname === "/api/requisitions") {
        requireAuth(user);
        let rows;
        if (user.role === "admin") {
          rows = db.prepare("SELECT * FROM requisitions ORDER BY id DESC").all();
        } else if (user.role === "supplier") {
          rows = db
            .prepare(
              `SELECT DISTINCT req.*
               FROM requisitions req
               JOIN rfqs r ON r.requisition_id = req.id
               JOIN suppliers s ON s.id = r.supplier_id
               WHERE s.user_id = ?
               ORDER BY req.id DESC`,
            )
            .all(user.id);
        } else {
          rows = db
            .prepare("SELECT * FROM requisitions WHERE buyer_id = ? ORDER BY id DESC")
            .all(user.id);
        }
        sendJson(res, 200, { requisitions: rows });
        return;
      }

      if (method === "POST" && pathname === "/api/requisitions") {
        requireRole(user, ["buyer", "admin"]);
        const body = await readJsonBody(req);
        const detail = createRequisition(db, user, body);
        sendJson(res, 201, { requisition: detail });
        return;
      }

      const reqMatch = pathname.match(/^\/api\/requisitions\/(\d+)(?:\/([a-z-/]+))?$/);
      if (reqMatch) {
        requireAuth(user);
        const reqId = Number(reqMatch[1]);
        const sub = reqMatch[2] || "";

        const current = db.prepare("SELECT * FROM requisitions WHERE id = ?").get(reqId);
        if (!current) {
          throw Object.assign(new Error("Requisition not found."), { statusCode: 404 });
        }

        if (method === "GET" && sub === "") {
          if (user.role === "buyer" && current.buyer_id !== user.id) {
            throw Object.assign(new Error("Forbidden."), { statusCode: 403 });
          }
          sendJson(res, 200, { requisition: getRequisitionDetail(db, reqId) });
          return;
        }

        if (method === "POST" && sub === "verify") {
          requireRole(user, ["buyer", "admin"]);
          const result = verifyRequisition(db, user, reqId);
          sendJson(res, 200, result);
          return;
        }

        if (method === "POST" && sub === "match") {
          requireRole(user, ["buyer", "admin"]);
          const detail = matchSuppliers(db, user, reqId);
          sendJson(res, 200, { requisition: detail });
          return;
        }

        if (method === "POST" && sub === "quotes") {
          requireRole(user, ["supplier", "admin"]);
          const body = await readJsonBody(req);
          const detail = submitQuotation(db, user, reqId, body);
          sendJson(res, 201, { requisition: detail });
          return;
        }

        if (method === "POST" && sub === "approve") {
          requireRole(user, ["buyer", "admin"]);
          const body = await readJsonBody(req);
          const detail = approveQuotation(db, user, reqId, Number(body.quoteId));
          sendJson(res, 200, { requisition: detail });
          return;
        }

        if (method === "POST" && sub === "pay/initiate") {
          requireRole(user, ["buyer", "admin"]);
          const result = await initiateRequisitionPayment(db, user, reqId);
          sendJson(res, 200, result);
          return;
        }

        if (method === "POST" && sub === "pay/verify") {
          requireRole(user, ["buyer", "admin"]);
          const body = await readJsonBody(req);
          const detail = await verifyRequisitionPayment(db, user, reqId, body);
          sendJson(res, 200, { requisition: detail });
          return;
        }

        if (method === "POST" && sub === "check") {
          requireRole(user, ["supplier", "admin"]);
          const body = await readJsonBody(req);
          const detail = recordQualityCheck(db, user, reqId, body);
          sendJson(res, 200, { requisition: detail });
          return;
        }

        if (method === "POST" && sub === "ship") {
          requireRole(user, ["supplier", "admin"]);
          const body = await readJsonBody(req);
          const detail = await dispatchShipment(db, user, reqId, body);
          sendJson(res, 200, { requisition: detail });
          return;
        }

        if (method === "POST" && sub === "deliver") {
          requireRole(user, ["buyer", "admin"]);
          const body = await readJsonBody(req);
          const detail = confirmDelivery(db, user, reqId, body);
          sendJson(res, 200, { requisition: detail });
          return;
        }
      }

      sendJson(res, 404, { error: "Not found" });
    } catch (error) {
      const statusCode =
        error && typeof error === "object" && "statusCode" in error ? Number(error.statusCode) : 500;
      const message = error instanceof Error ? error.message : "Internal server error";
      const code = error && typeof error === "object" && "code" in error ? error.code : undefined;
      sendJson(res, statusCode, { error: message, ...(code ? { code } : {}) });
    }
  });
}

if (process.argv[1] && process.argv[1].endsWith("server.mjs")) {
  const port = Number(process.env.PORT || 8000);
  const db = openDatabase();
  runMigrations(db);
  if (process.env.SEED_DEMO === "true") seedDatabase(db);
  const server = createAppServer(db);
  server.listen(port, () => {
    console.log(`Reoship backend listening on http://localhost:${port}`);
  });
}
