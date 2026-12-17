import crypto from "node:crypto";
import { initiatePayment, verifyPayment } from "./adapters/payment.mjs";
import { createShipmentDispatch } from "./adapters/shipping.mjs";
import { saveUploadedFile } from "./adapters/storage.mjs";
import { parseBomText } from "./parser.mjs";

export const STAGES = [
  "REQUEST",
  "VERIFY",
  "MATCH",
  "COMPARE",
  "APPROVE",
  "PAY",
  "CHECK",
  "SHIP",
  "DELIVER",
];

function logActivity(db, { requisitionId, actor, fromStage, toStage, action, details = {} }) {
  db.prepare(
    `INSERT INTO activity_logs (requisition_id, actor_id, actor_role, from_stage, to_stage, action, details_json)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
  ).run(
    requisitionId,
    actor?.id ?? null,
    actor?.role ?? "system",
    fromStage ?? null,
    toStage,
    action,
    JSON.stringify(details),
  );
}

function notifyUser(db, { userId, requisitionId, title, message }) {
  if (!userId) return;
  db.prepare(
    "INSERT INTO notifications (user_id, requisition_id, title, message) VALUES (?, ?, ?, ?)",
  ).run(userId, requisitionId, title, message);
}

export function getRequisitionDetail(db, id) {
  const req = db.prepare("SELECT * FROM requisitions WHERE id = ?").get(id);
  if (!req) return null;

  const items = db
    .prepare("SELECT * FROM requisition_items WHERE requisition_id = ? ORDER BY id ASC")
    .all(id);
  const attachments = db
    .prepare("SELECT id, filename, mime_type, size_bytes, created_at FROM attachments WHERE requisition_id = ?")
    .all(id);
  const rfqs = db
    .prepare(
      `SELECT r.*, s.name AS supplier_name, s.ports_json, s.lead_time_days AS supplier_lead_time, s.rating
       FROM rfqs r JOIN suppliers s ON s.id = r.supplier_id
       WHERE r.requisition_id = ? ORDER BY r.id ASC`,
    )
    .all(id);
  const quotes = db
    .prepare(
      `SELECT q.*, s.name AS supplier_name, s.rating
       FROM quotations q JOIN suppliers s ON s.id = q.supplier_id
       WHERE q.requisition_id = ? ORDER BY q.total_price ASC, q.lead_time_days ASC`,
    )
    .all(id);
  const payments = db
    .prepare("SELECT id, provider, provider_ref, amount_cents, currency, status, verified_at, created_at FROM payments WHERE requisition_id = ? ORDER BY id DESC")
    .all(id);
  const qualityChecks = db
    .prepare("SELECT * FROM quality_checks WHERE requisition_id = ? ORDER BY id DESC")
    .all(id);
  const shipment = db.prepare("SELECT * FROM shipments WHERE requisition_id = ?").get(id) || null;
  const activities = db
    .prepare("SELECT * FROM activity_logs WHERE requisition_id = ? ORDER BY id DESC")
    .all(id);

  return {
    ...req,
    verification_report: req.verification_report_json
      ? JSON.parse(req.verification_report_json)
      : null,
    items,
    attachments,
    rfqs,
    quotes,
    payments,
    qualityChecks,
    shipment,
    activities,
  };
}

export function createRequisition(db, actor, payload) {
  const vesselName = String(payload.vesselName || "").trim();
  const destinationPort = String(payload.destinationPort || "").trim();
  const eta = String(payload.eta || "").trim();
  const requiredDeliveryDate = String(payload.requiredDeliveryDate || "").trim();
  const rawPrompt = String(payload.rawPrompt || "").trim();
  const sourceMode = ["text", "bom", "plm"].includes(payload.sourceMode) ? payload.sourceMode : "text";

  if (!vesselName || !destinationPort || !requiredDeliveryDate) {
    throw Object.assign(
      new Error("Vessel name, destination port, and required delivery date are required."),
      { statusCode: 400 },
    );
  }

  let savedAttachment = null;
  let parsedAttachmentItems = [];
  if (payload.attachment && payload.attachment.contentBase64) {
    savedAttachment = saveUploadedFile(payload.attachment);
    if (savedAttachment.textPreview) {
      parsedAttachmentItems = parseBomText(savedAttachment.textPreview);
    }
  }

  let items = Array.isArray(payload.items) ? payload.items : [];
  if (items.length === 0 && parsedAttachmentItems.length > 0) {
    items = parsedAttachmentItems;
  } else if (items.length === 0 && rawPrompt) {
    items = parseBomText(rawPrompt);
  }

  if (items.length === 0) {
    throw Object.assign(
      new Error("Provide at least one item via description, BOM paste, upload, or PLM."),
      { statusCode: 400 },
    );
  }

  const referenceCode = `RS-${crypto.randomInt(1000, 9999)}`;
  const res = db
    .prepare(
      `INSERT INTO requisitions
       (reference_code, buyer_id, vessel_name, destination_port, eta, required_delivery_date, raw_prompt, source_mode, stage, status_detail)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'REQUEST', 'Requisition received and queued for verification')`,
    )
    .run(
      referenceCode,
      actor.id,
      vesselName,
      destinationPort,
      eta || requiredDeliveryDate,
      requiredDeliveryDate,
      rawPrompt,
      sourceMode,
    );

  const reqId = Number(res.lastInsertRowid);
  const insertItem = db.prepare(
    `INSERT INTO requisition_items (requisition_id, part_number, description, quantity, unit, specs)
     VALUES (?, ?, ?, ?, ?, ?)`,
  );

  for (const item of items) {
    insertItem.run(
      reqId,
      String(item.partNumber || "").trim(),
      String(item.description || "").trim(),
      Number(item.quantity ?? 0),
      String(item.unit || "pcs").trim() || "pcs",
      String(item.specs || "").trim(),
    );
  }

  if (savedAttachment) {
    db.prepare(
      `INSERT INTO attachments (requisition_id, filename, mime_type, size_bytes, storage_path, uploaded_by)
       VALUES (?, ?, ?, ?, ?, ?)`,
    ).run(
      reqId,
      savedAttachment.filename,
      savedAttachment.mimeType,
      savedAttachment.sizeBytes,
      savedAttachment.storagePath,
      actor.id,
    );
  }

  logActivity(db, {
    requisitionId: reqId,
    actor,
    fromStage: null,
    toStage: "REQUEST",
    action: "Requisition submitted",
    details: { referenceCode, itemCount: items.length, sourceMode },
  });

  notifyUser(db, {
    userId: actor.id,
    requisitionId: reqId,
    title: `Requisition ${referenceCode} received`,
    message: `Submitted ${items.length} line item(s) for ${vesselName} at ${destinationPort}.`,
  });

  return getRequisitionDetail(db, reqId);
}

export function verifyRequisition(db, actor, reqId) {
  const req = db.prepare("SELECT * FROM requisitions WHERE id = ?").get(reqId);
  if (!req) throw Object.assign(new Error("Requisition not found."), { statusCode: 404 });
  if (req.stage !== "REQUEST" && req.stage !== "VERIFY") {
    throw Object.assign(new Error(`Cannot verify requisition from stage '${req.stage}'.`), {
      statusCode: 409,
    });
  }

  const items = db.prepare("SELECT * FROM requisition_items WHERE requisition_id = ?").all(reqId);
  const errors = [];
  const warnings = [];
  const seenKeys = new Set();

  const updateItemStmt = db.prepare(
    "UPDATE requisition_items SET verification_status = ?, verification_note = ? WHERE id = ?",
  );

  for (const item of items) {
    const itemErrors = [];
    const itemWarnings = [];
    if (!item.description || item.description.length < 2) {
      itemErrors.push("Missing item description");
    }
    if (!Number.isFinite(item.quantity) || item.quantity <= 0) {
      itemErrors.push("Quantity must be greater than 0");
    }
    if (!item.partNumber) {
      itemWarnings.push("No IMPA/part number specified (matched by description)");
    }

    const dedupeKey = `${(item.partNumber || "").toLowerCase()}::${item.description.toLowerCase()}`;
    if (seenKeys.has(dedupeKey)) {
      itemErrors.push("Duplicate line item detected");
    }
    seenKeys.add(dedupeKey);

    if (itemErrors.length > 0) {
      errors.push({ itemId: item.id, description: item.description, issues: itemErrors });
      updateItemStmt.run("flagged", itemErrors.join("; "), item.id);
    } else if (itemWarnings.length > 0) {
      warnings.push({ itemId: item.id, description: item.description, notes: itemWarnings });
      updateItemStmt.run("verified", itemWarnings.join("; "), item.id);
    } else {
      updateItemStmt.run("verified", "Spec and quantity verified", item.id);
    }
  }

  const deliveryTime = Date.parse(req.required_delivery_date);
  if (Number.isNaN(deliveryTime)) {
    errors.push({ field: "requiredDeliveryDate", issues: ["Invalid required delivery date"] });
  }

  const passed = errors.length === 0;
  const report = {
    passed,
    checkedCount: items.length,
    errors,
    warnings,
    checkedAt: new Date().toISOString(),
  };

  if (!passed) {
    db.prepare(
      `UPDATE requisitions SET verification_report_json = ?, status_detail = ?, updated_at = datetime('now') WHERE id = ?`,
    ).run(JSON.stringify(report), `Verification flagged ${errors.length} issue(s)`, reqId);
    logActivity(db, {
      requisitionId: reqId,
      actor,
      fromStage: req.stage,
      toStage: req.stage,
      action: "Verification flagged issues",
      details: report,
    });
    return { passed: false, report, requisition: getRequisitionDetail(db, reqId) };
  }

  db.prepare(
    `UPDATE requisitions SET stage = 'VERIFY', verification_report_json = ?, status_detail = ?, updated_at = datetime('now') WHERE id = ?`,
  ).run(JSON.stringify(report), `${items.length}/${items.length} line items verified`, reqId);

  logActivity(db, {
    requisitionId: reqId,
    actor,
    fromStage: req.stage,
    toStage: "VERIFY",
    action: "Specifications and quantities verified",
    details: report,
  });

  return { passed: true, report, requisition: getRequisitionDetail(db, reqId) };
}

export function matchSuppliers(db, actor, reqId) {
  const req = db.prepare("SELECT * FROM requisitions WHERE id = ?").get(reqId);
  if (!req) throw Object.assign(new Error("Requisition not found."), { statusCode: 404 });
  if (req.stage !== "VERIFY" && req.stage !== "MATCH") {
    throw Object.assign(new Error(`Requisition must pass VERIFY before MATCH (currently '${req.stage}').`), {
      statusCode: 409,
    });
  }

  const suppliers = db.prepare("SELECT * FROM suppliers WHERE verified = 1").all();
  const targetPort = req.destination_port.toLowerCase();

  const matched = suppliers.filter((s) => {
    const ports = JSON.parse(s.ports_json || "[]").map((p) => String(p).toLowerCase());
    return ports.some((p) => targetPort.includes(p) || p.includes(targetPort));
  });

  if (matched.length === 0) {
    throw Object.assign(
      new Error(`No verified suppliers found covering port '${req.destination_port}'.`),
      { statusCode: 422 },
    );
  }

  const insertRfq = db.prepare(
    "INSERT OR IGNORE INTO rfqs (requisition_id, supplier_id, status) VALUES (?, ?, 'sent')",
  );

  for (const supplier of matched) {
    insertRfq.run(reqId, supplier.id);
    if (supplier.user_id) {
      notifyUser(db, {
        userId: supplier.user_id,
        requisitionId: reqId,
        title: `New RFQ for ${req.reference_code}`,
        message: `${req.vessel_name} needs supplies at ${req.destination_port} by ${req.required_delivery_date}.`,
      });
    }
  }

  db.prepare(
    `UPDATE requisitions SET stage = 'MATCH', status_detail = ?, updated_at = datetime('now') WHERE id = ?`,
  ).run(`${matched.length} supplier(s) matched and sent RFQs`, reqId);

  logActivity(db, {
    requisitionId: reqId,
    actor,
    fromStage: req.stage,
    toStage: "MATCH",
    action: "Matched port suppliers and dispatched RFQs",
    details: { matchedSupplierIds: matched.map((m) => m.id) },
  });

  return getRequisitionDetail(db, reqId);
}

export function submitQuotation(db, actor, reqId, payload) {
  const req = db.prepare("SELECT * FROM requisitions WHERE id = ?").get(reqId);
  if (!req) throw Object.assign(new Error("Requisition not found."), { statusCode: 404 });
  if (!["MATCH", "COMPARE"].includes(req.stage)) {
    throw Object.assign(new Error(`Cannot submit quotation in stage '${req.stage}'.`), {
      statusCode: 409,
    });
  }

  let supplierId = Number(payload.supplierId);
  if (!supplierId && actor.role === "supplier") {
    const owned = db.prepare("SELECT id FROM suppliers WHERE user_id = ?").get(actor.id);
    if (owned) supplierId = owned.id;
  }
  if (!supplierId) {
    throw Object.assign(new Error("Valid supplierId is required."), { statusCode: 400 });
  }

  const supplier = db.prepare("SELECT * FROM suppliers WHERE id = ?").get(supplierId);
  if (!supplier) throw Object.assign(new Error("Supplier not found."), { statusCode: 404 });

  if (actor.role === "supplier" && supplier.user_id && supplier.user_id !== actor.id) {
    throw Object.assign(new Error("Suppliers can only submit quotes for their own account."), {
      statusCode: 403,
    });
  }

  const unitPriceTotal = Number(payload.unitPriceTotal);
  const shippingCost = Number(payload.shippingCost ?? 0);
  const leadTimeDays = Number(payload.leadTimeDays ?? supplier.lead_time_days);
  if (!Number.isFinite(unitPriceTotal) || unitPriceTotal <= 0) {
    throw Object.assign(new Error("unitPriceTotal must be a positive number."), { statusCode: 400 });
  }
  const totalPrice = unitPriceTotal + (Number.isFinite(shippingCost) ? shippingCost : 0);

  const rfq = db
    .prepare("SELECT id FROM rfqs WHERE requisition_id = ? AND supplier_id = ?")
    .get(reqId, supplierId);
  if (rfq) {
    db.prepare("UPDATE rfqs SET status = 'quoted' WHERE id = ?").run(rfq.id);
  }

  db.prepare(
    `INSERT INTO quotations
     (requisition_id, supplier_id, rfq_id, unit_price_total, shipping_cost, total_price, currency, lead_time_days, availability_status, notes)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
  ).run(
    reqId,
    supplierId,
    rfq?.id ?? null,
    Math.round(unitPriceTotal),
    Math.round(shippingCost),
    Math.round(totalPrice),
    String(payload.currency || "USD"),
    Math.max(1, Math.round(leadTimeDays)),
    String(payload.availabilityStatus || "In stock"),
    String(payload.notes || ""),
  );

  db.prepare(
    `UPDATE requisitions SET stage = 'COMPARE', status_detail = 'Quotations received and ready for comparison', updated_at = datetime('now') WHERE id = ?`,
  ).run(reqId);

  logActivity(db, {
    requisitionId: reqId,
    actor,
    fromStage: req.stage,
    toStage: "COMPARE",
    action: `Quotation submitted by ${supplier.name}`,
    details: { supplierId, totalPrice, leadTimeDays },
  });

  notifyUser(db, {
    userId: req.buyer_id,
    requisitionId: reqId,
    title: `New quote for ${req.reference_code}`,
    message: `${supplier.name} quoted $${totalPrice} (${leadTimeDays}d lead time).`,
  });

  return getRequisitionDetail(db, reqId);
}

export function approveQuotation(db, actor, reqId, quoteId) {
  const req = db.prepare("SELECT * FROM requisitions WHERE id = ?").get(reqId);
  if (!req) throw Object.assign(new Error("Requisition not found."), { statusCode: 404 });
  if (req.stage !== "COMPARE") {
    throw Object.assign(new Error(`Requisition must be in COMPARE before APPROVE (currently '${req.stage}').`), {
      statusCode: 409,
    });
  }

  const quote = db
    .prepare("SELECT * FROM quotations WHERE id = ? AND requisition_id = ?")
    .get(quoteId, reqId);
  if (!quote) throw Object.assign(new Error("Quotation not found for this requisition."), { statusCode: 404 });

  db.prepare("UPDATE quotations SET status = 'rejected' WHERE requisition_id = ? AND id != ?").run(
    reqId,
    quoteId,
  );
  db.prepare("UPDATE quotations SET status = 'approved' WHERE id = ?").run(quoteId);

  db.prepare(
    `UPDATE requisitions SET stage = 'APPROVE', approved_quote_id = ?, status_detail = 'Purchase order approved and locked', updated_at = datetime('now') WHERE id = ?`,
  ).run(quoteId, reqId);

  logActivity(db, {
    requisitionId: reqId,
    actor,
    fromStage: req.stage,
    toStage: "APPROVE",
    action: "Quotation approved",
    details: { quoteId, totalPrice: quote.total_price },
  });

  return getRequisitionDetail(db, reqId);
}

export async function initiateRequisitionPayment(db, actor, reqId) {
  const req = db.prepare("SELECT * FROM requisitions WHERE id = ?").get(reqId);
  if (!req) throw Object.assign(new Error("Requisition not found."), { statusCode: 404 });
  if (req.stage !== "APPROVE" && req.stage !== "PAY") {
    throw Object.assign(new Error(`Requisition must be approved before payment (currently '${req.stage}').`), {
      statusCode: 409,
    });
  }
  const quote = db.prepare("SELECT * FROM quotations WHERE id = ?").get(req.approved_quote_id);
  if (!quote) throw Object.assign(new Error("Approved quotation missing."), { statusCode: 400 });

  const amountCents = Math.round(quote.total_price * 100);
  const intent = await initiatePayment({
    requisitionId: reqId,
    referenceCode: req.reference_code,
    amountCents,
    currency: quote.currency,
  });

  const payRes = db
    .prepare(
      `INSERT INTO payments (requisition_id, provider, provider_ref, signature, amount_cents, currency, status)
       VALUES (?, ?, ?, ?, ?, ?, 'pending')`,
    )
    .run(reqId, intent.provider, intent.providerRef, intent.signature, amountCents, intent.currency);

  logActivity(db, {
    requisitionId: reqId,
    actor,
    fromStage: req.stage,
    toStage: req.stage,
    action: "Payment initiated",
    details: { provider: intent.provider, providerRef: intent.providerRef, amountCents },
  });

  return {
    paymentId: Number(payRes.lastInsertRowid),
    ...intent,
    requisition: getRequisitionDetail(db, reqId),
  };
}

export async function verifyRequisitionPayment(db, actor, reqId, payload) {
  const req = db.prepare("SELECT * FROM requisitions WHERE id = ?").get(reqId);
  if (!req) throw Object.assign(new Error("Requisition not found."), { statusCode: 404 });
  if (req.stage !== "APPROVE") {
    throw Object.assign(new Error(`Cannot verify payment from stage '${req.stage}'.`), {
      statusCode: 409,
    });
  }

  const payment = db
    .prepare("SELECT * FROM payments WHERE id = ? AND requisition_id = ?")
    .get(payload.paymentId, reqId);
  if (!payment) throw Object.assign(new Error("Payment record not found."), { statusCode: 404 });

  const result = await verifyPayment({
    requisitionId: reqId,
    provider: payment.provider,
    providerRef: payment.provider_ref,
    signature: payload.signature || payment.signature,
    amountCents: payment.amount_cents,
  });

  if (!result.verified) {
    db.prepare("UPDATE payments SET status = 'failed' WHERE id = ?").run(payment.id);
    throw Object.assign(new Error(result.reason || "Payment verification failed."), { statusCode: 402 });
  }

  db.prepare(
    "UPDATE payments SET status = 'verified', verified_at = datetime('now') WHERE id = ?",
  ).run(payment.id);
  db.prepare(
    `UPDATE requisitions SET stage = 'PAY', payment_status = 'verified', status_detail = 'Payment verified and cleared', updated_at = datetime('now') WHERE id = ?`,
  ).run(reqId);

  logActivity(db, {
    requisitionId: reqId,
    actor,
    fromStage: req.stage,
    toStage: "PAY",
    action: "Payment verified server-side",
    details: { paymentId: payment.id, provider: payment.provider, amountCents: payment.amount_cents },
  });

  return getRequisitionDetail(db, reqId);
}

export function recordQualityCheck(db, actor, reqId, payload) {
  const req = db.prepare("SELECT * FROM requisitions WHERE id = ?").get(reqId);
  if (!req) throw Object.assign(new Error("Requisition not found."), { statusCode: 404 });
  if (req.stage !== "PAY") {
    throw Object.assign(new Error(`Payment must be verified before CHECK (currently '${req.stage}').`), {
      statusCode: 409,
    });
  }

  const packingListOk = Boolean(payload.packingListOk);
  const certificatesOk = Boolean(payload.certificatesOk);
  const quantityOk = Boolean(payload.quantityOk);
  const passed = packingListOk && certificatesOk && quantityOk;

  db.prepare(
    `INSERT INTO quality_checks (requisition_id, inspector_id, packing_list_ok, certificates_ok, quantity_ok, notes, passed)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
  ).run(
    reqId,
    actor.id,
    packingListOk ? 1 : 0,
    certificatesOk ? 1 : 0,
    quantityOk ? 1 : 0,
    String(payload.notes || ""),
    passed ? 1 : 0,
  );

  if (!passed) {
    logActivity(db, {
      requisitionId: reqId,
      actor,
      fromStage: req.stage,
      toStage: req.stage,
      action: "Quality check failed",
      details: { packingListOk, certificatesOk, quantityOk },
    });
    throw Object.assign(
      new Error("All quality checks (packing list, certificates, quantity) must pass to advance."),
      { statusCode: 422 },
    );
  }

  db.prepare(
    `UPDATE requisitions SET stage = 'CHECK', status_detail = 'Quality and compliance paperwork verified', updated_at = datetime('now') WHERE id = ?`,
  ).run(reqId);

  logActivity(db, {
    requisitionId: reqId,
    actor,
    fromStage: req.stage,
    toStage: "CHECK",
    action: "Quality and paperwork passed",
    details: { notes: payload.notes || "" },
  });

  return getRequisitionDetail(db, reqId);
}

export async function dispatchShipment(db, actor, reqId, payload) {
  const req = db.prepare("SELECT * FROM requisitions WHERE id = ?").get(reqId);
  if (!req) throw Object.assign(new Error("Requisition not found."), { statusCode: 404 });
  if (req.stage !== "CHECK" && req.stage !== "SHIP") {
    throw Object.assign(new Error(`Quality check must pass before SHIP (currently '${req.stage}').`), {
      statusCode: 409,
    });
  }

  const existing = db.prepare("SELECT * FROM shipments WHERE requisition_id = ?").get(reqId);
  if (!existing) {
    const dispatch = await createShipmentDispatch({
      referenceCode: req.reference_code,
      carrier: String(payload.carrier || "Reoship Port Launch"),
      destinationPort: req.destination_port,
    });
    db.prepare(
      `INSERT INTO shipments (requisition_id, carrier, tracking_number, status)
       VALUES (?, ?, ?, ?)`,
    ).run(reqId, dispatch.carrier, dispatch.trackingNumber, payload.status || "dispatched");
  } else {
    const nextStatus = ["preparing", "dispatched", "at_port_gate", "launch_en_route"].includes(
      payload.status,
    )
      ? payload.status
      : "launch_en_route";
    db.prepare(
      "UPDATE shipments SET status = ?, updated_at = datetime('now') WHERE requisition_id = ?",
    ).run(nextStatus, reqId);
  }

  db.prepare(
    `UPDATE requisitions SET stage = 'SHIP', status_detail = 'Shipment dispatched and tracked to vessel', updated_at = datetime('now') WHERE id = ?`,
  ).run(reqId);

  logActivity(db, {
    requisitionId: reqId,
    actor,
    fromStage: req.stage,
    toStage: "SHIP",
    action: "Shipment dispatched / tracking updated",
    details: { status: payload.status || "dispatched" },
  });

  notifyUser(db, {
    userId: req.buyer_id,
    requisitionId: reqId,
    title: `${req.reference_code} is en route`,
    message: `Shipment for ${req.vessel_name} is in transit to ${req.destination_port}.`,
  });

  return getRequisitionDetail(db, reqId);
}

export function confirmDelivery(db, actor, reqId, payload) {
  const req = db.prepare("SELECT * FROM requisitions WHERE id = ?").get(reqId);
  if (!req) throw Object.assign(new Error("Requisition not found."), { statusCode: 404 });
  if (req.stage !== "SHIP") {
    throw Object.assign(new Error(`Order must be in SHIP before DELIVER (currently '${req.stage}').`), {
      statusCode: 409,
    });
  }

  const signedBy = String(payload.signedBy || "").trim();
  if (!signedBy) {
    throw Object.assign(new Error("Proof of delivery signer name is required."), { statusCode: 400 });
  }

  db.prepare(
    `UPDATE shipments
     SET status = 'delivered', pod_signed_by = ?, pod_notes = ?, delivered_at = datetime('now'), updated_at = datetime('now')
     WHERE requisition_id = ?`,
  ).run(signedBy, String(payload.notes || ""), reqId);

  db.prepare(
    `UPDATE requisitions SET stage = 'DELIVER', status_detail = ?, updated_at = datetime('now') WHERE id = ?`,
  ).run(`Delivered and signed onboard by ${signedBy}`, reqId);

  logActivity(db, {
    requisitionId: reqId,
    actor,
    fromStage: req.stage,
    toStage: "DELIVER",
    action: "Delivery confirmed & order closed",
    details: { signedBy, notes: payload.notes || "" },
  });

  notifyUser(db, {
    userId: req.buyer_id,
    requisitionId: reqId,
    title: `${req.reference_code} delivered`,
    message: `Signed onboard by ${signedBy}. Order is now closed.`,
  });

  return getRequisitionDetail(db, reqId);
}
