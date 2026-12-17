import { useCallback, useEffect, useState, type ChangeEvent, type FormEvent } from "react";
import { createFileRoute } from "@tanstack/react-router";
import {
  ArrowUp,
  Check,
  ClipboardCheck,
  CreditCard,
  FileSpreadsheet,
  Lock,
  PackageCheck,
  Paperclip,
  Scale,
  Search,
  Ship,
  ShieldCheck,
  Sparkles,
  Truck,
} from "lucide-react";

import { SiteFooter, SiteHeader } from "@/components/reoship-site";
import {
  api,
  type AuthUser,
  type RequisitionDetail,
  type WorkflowStage,
} from "@/lib/api";

const STAGES: WorkflowStage[] = [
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

export const Route = createFileRoute("/request")({
  head: () => ({
    meta: [
      { title: "Reoship | Request Desk & Live Procurement" },
      {
        name: "description",
        content: "Submit marine supply requisitions, compare quotes, pay, and track vessel delivery.",
      },
    ],
  }),
  component: RequestDeskPage,
});

function fileToBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const result = String(reader.result || "");
      const idx = result.indexOf(",");
      resolve(idx >= 0 ? result.slice(idx + 1) : result);
    };
    reader.onerror = () => reject(new Error("Failed to read file."));
    reader.readAsDataURL(file);
  });
}

function RequestDeskPage() {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [authEmail, setAuthEmail] = useState("buyer@reoship.com");
  const [authPassword, setAuthPassword] = useState("reoship-buyer-123");
  const [authError, setAuthError] = useState("");
  const [loadingAuth, setLoadingAuth] = useState(true);

  const [sourceMode, setSourceMode] = useState<"text" | "bom" | "plm">("text");
  const [vesselName, setVesselName] = useState("MV Ocean Crest");
  const [destinationPort, setDestinationPort] = useState("Singapore");
  const [eta, setEta] = useState("2026-12-22T18:00");
  const [requiredDeliveryDate, setRequiredDeliveryDate] = useState("2026-12-22");
  const [rawPrompt, setRawPrompt] = useState(
    "12 pcs Hydraulic filter kit\n8 pcs Deck safety harnesses\n2 coils Mooring rope coil (220m)",
  );
  const [attachment, setAttachment] = useState<{
    filename: string;
    mimeType: string;
    contentBase64: string;
  } | null>(null);

  const [orders, setOrders] = useState<RequisitionDetail[]>([]);
  const [activeOrder, setActiveOrder] = useState<RequisitionDetail | null>(null);
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState<{ type: "ok" | "err"; text: string } | null>(null);

  // Stage action inputs
  const [quoteUnitPrice, setQuoteUnitPrice] = useState("4000");
  const [quoteShipping, setQuoteShipping] = useState("280");
  const [quoteLeadDays, setQuoteLeadDays] = useState("1");
  const [quoteNotes, setQuoteNotes] = useState("In stock at port warehouse");
  const [podSigner, setPodSigner] = useState("Chief Officer R. Nair");
  const [podNotes, setPodNotes] = useState("All crates received intact");
  const [pendingPayment, setPendingPayment] = useState<{
    paymentId: number;
    provider: string;
    providerRef: string;
    signature: string;
    amountCents: number;
  } | null>(null);

  const refreshOrders = useCallback(async (selectId?: number) => {
    try {
      const { requisitions } = await api.listRequisitions();
      setOrders(requisitions);
      const targetId = selectId ?? requisitions[0]?.id;
      if (targetId) {
        const { requisition } = await api.getRequisition(targetId);
        setActiveOrder(requisition);
      } else {
        setActiveOrder(null);
      }
    } catch {
      setOrders([]);
    }
  }, []);

  useEffect(() => {
    api
      .getMe()
      .then(({ user: me }) => {
        setUser(me);
        if (me) void refreshOrders();
      })
      .catch(() => setUser(null))
      .finally(() => setLoadingAuth(false));
  }, [refreshOrders]);

  async function handleLogin(email: string, password: string) {
    setAuthError("");
    try {
      const res = await api.login(email, password);
      window.localStorage.setItem("reoship_token", res.token);
      setUser(res.user);
      await refreshOrders();
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : "Login failed");
    }
  }

  async function handleLogout() {
    await api.logout().catch(() => {});
    window.localStorage.removeItem("reoship_token");
    setUser(null);
    setOrders([]);
    setActiveOrder(null);
  }

  async function handleFileSelect(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;
    try {
      const contentBase64 = await fileToBase64(file);
      setAttachment({
        filename: file.name,
        mimeType: file.type || "application/octet-stream",
        contentBase64,
      });
      setSourceMode("bom");
      setFeedback({ type: "ok", text: `Attached ${file.name} (${Math.round(file.size / 1024)} KB)` });
    } catch (err) {
      setFeedback({ type: "err", text: err instanceof Error ? err.message : "File read failed" });
    }
  }

  async function handlePlmImport() {
    setBusy(true);
    setFeedback(null);
    try {
      const res = await api.importPlm("PLM-DECK-2026", true);
      const formatted = res.items
        .map((it) => `${it.partNumber}, ${it.description}, ${it.quantity}, ${it.unit}, ${it.specs}`)
        .join("\n");
      setRawPrompt(formatted);
      setSourceMode("plm");
      setFeedback({ type: "ok", text: `Imported ${res.items.length} items from ${res.assemblyId}` });
    } catch (err) {
      setFeedback({ type: "err", text: err instanceof Error ? err.message : "PLM import failed" });
    } finally {
      setBusy(false);
    }
  }

  async function handleCreateRequisition(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    setFeedback(null);
    try {
      const { requisition } = await api.createRequisition({
        vesselName,
        destinationPort,
        eta,
        requiredDeliveryDate,
        rawPrompt,
        sourceMode,
        ...(attachment ? { attachment } : {}),
      });
      setAttachment(null);
      setFeedback({
        type: "ok",
        text: `Requisition ${requisition.reference_code} received. Ready for verification.`,
      });
      await refreshOrders(requisition.id);
    } catch (err) {
      setFeedback({ type: "err", text: err instanceof Error ? err.message : "Submission failed" });
    } finally {
      setBusy(false);
    }
  }

  async function runAction(fn: () => Promise<unknown>, okMessage: string) {
    setBusy(true);
    setFeedback(null);
    try {
      await fn();
      setFeedback({ type: "ok", text: okMessage });
      if (activeOrder) await refreshOrders(activeOrder.id);
    } catch (err) {
      setFeedback({ type: "err", text: err instanceof Error ? err.message : "Action failed" });
    } finally {
      setBusy(false);
    }
  }

  const activeStageIdx = activeOrder ? STAGES.indexOf(activeOrder.stage) : -1;

  return (
    <div className="min-h-screen text-foreground">
      <SiteHeader />
      <main className="request-page">
        <div className="site-container">
          <div className="request-topbar">
            <div>
              <span className="eyebrow">Reoship · Request Desk</span>
              <h1 className="request-title">Tell Reoship what you need and by when.</h1>
              <p className="request-sub">
                Type in plain English, paste or upload a BOM, or pull from your PLM. Every stage
                persists to the live order pipeline.
              </p>
            </div>
            <div className="request-auth-box">
              {loadingAuth ? (
                <span className="wd-label">Checking session...</span>
              ) : user ? (
                <div className="request-user-pill">
                  <div>
                    <strong>{user.name}</strong>
                    <span>
                      {user.company} · <em>{user.role}</em>
                    </span>
                  </div>
                  <div className="request-role-switch">
                    <button
                      type="button"
                      className="wd-ctrl-btn"
                      onClick={() => handleLogin("buyer@reoship.com", "reoship-buyer-123")}
                    >
                      Switch Buyer
                    </button>
                    <button
                      type="button"
                      className="wd-ctrl-btn"
                      onClick={() => handleLogin("supplier@harborline.com", "reoship-supplier-123")}
                    >
                      Switch Supplier
                    </button>
                    <button type="button" className="wd-ctrl-btn" onClick={handleLogout}>
                      Sign out
                    </button>
                  </div>
                </div>
              ) : (
                <div className="request-login-card">
                  <div className="request-login-presets">
                    <button
                      type="button"
                      className="wd-ctrl-btn wd-ctrl-play"
                      onClick={() => handleLogin("buyer@reoship.com", "reoship-buyer-123")}
                    >
                      <Lock size={14} aria-hidden="true" /> Sign in as Demo Buyer
                    </button>
                    <button
                      type="button"
                      className="wd-ctrl-btn"
                      onClick={() => handleLogin("supplier@harborline.com", "reoship-supplier-123")}
                    >
                      Demo Supplier
                    </button>
                    <button
                      type="button"
                      className="wd-ctrl-btn"
                      onClick={() => handleLogin("admin@reoship.com", "reoship-admin-123")}
                    >
                      Demo Admin
                    </button>
                  </div>
                  <div className="request-login-fields">
                    <input
                      className="text-input"
                      value={authEmail}
                      onChange={(e) => setAuthEmail(e.target.value)}
                      placeholder="Email"
                      aria-label="Email"
                    />
                    <input
                      className="text-input"
                      type="password"
                      value={authPassword}
                      onChange={(e) => setAuthPassword(e.target.value)}
                      placeholder="Password"
                      aria-label="Password"
                    />
                    <button
                      type="button"
                      className="button-primary"
                      onClick={() => handleLogin(authEmail, authPassword)}
                    >
                      Sign in
                    </button>
                  </div>
                  {authError ? <p className="field-error">{authError}</p> : null}
                </div>
              )}
            </div>
          </div>

          {feedback ? (
            <div
              className={`request-banner ${feedback.type === "err" ? "is-error" : "is-ok"}`}
              role="status"
            >
              {feedback.text}
            </div>
          ) : null}

          <div className="request-grid">
            {/* Waybill-inspired Conversational Request Desk */}
            <section className="desk-card" aria-label="Order Request Desk">
              <div className="desk-head">
                <span className="desk-dot-label">
                  <span className="desk-green-dot" aria-hidden="true" />
                  REOSHIP · ORDER DESK
                </span>
                <span className="desk-status-tag">{activeOrder ? "Active" : "Draft"}</span>
              </div>

              <form onSubmit={handleCreateRequisition} className="desk-body">
                <p className="desk-prompt-hint">Your team · new request</p>
                <div className="desk-mode-pills" role="group" aria-label="Requirement source">
                  <button
                    type="button"
                    className={`desk-pill${sourceMode === "plm" ? " is-selected" : ""}`}
                    onClick={handlePlmImport}
                    disabled={!user || busy}
                  >
                    from your PLM
                  </button>
                  <label className={`desk-pill${sourceMode === "bom" ? " is-selected" : ""}`}>
                    paste or upload BOM
                    <input
                      type="file"
                      accept=".csv,.xlsx,.pdf,.txt"
                      className="sr-only"
                      onChange={handleFileSelect}
                    />
                  </label>
                  <button
                    type="button"
                    className={`desk-pill${sourceMode === "text" ? " is-selected" : ""}`}
                    onClick={() => setSourceMode("text")}
                  >
                    just type it
                  </button>
                </div>

                <div className="desk-meta-grid">
                  <div>
                    <label htmlFor="req-vessel">Vessel</label>
                    <input
                      id="req-vessel"
                      className="text-input"
                      value={vesselName}
                      onChange={(e) => setVesselName(e.target.value)}
                      required
                    />
                  </div>
                  <div>
                    <label htmlFor="req-port">Destination port</label>
                    <input
                      id="req-port"
                      className="text-input"
                      value={destinationPort}
                      onChange={(e) => setDestinationPort(e.target.value)}
                      required
                    />
                  </div>
                  <div>
                    <label htmlFor="req-eta">Vessel ETA</label>
                    <input
                      id="req-eta"
                      type="datetime-local"
                      className="text-input"
                      value={eta}
                      onChange={(e) => setEta(e.target.value)}
                    />
                  </div>
                  <div>
                    <label htmlFor="req-date">Required delivery</label>
                    <input
                      id="req-date"
                      type="date"
                      className="text-input"
                      value={requiredDeliveryDate}
                      onChange={(e) => setRequiredDeliveryDate(e.target.value)}
                      required
                    />
                  </div>
                </div>

                {attachment ? (
                  <div className="desk-attachment-chip">
                    <Paperclip size={14} aria-hidden="true" />
                    <span>{attachment.filename}</span>
                    <button type="button" onClick={() => setAttachment(null)}>
                      Remove
                    </button>
                  </div>
                ) : null}

                <div className="desk-composer">
                  <textarea
                    className="desk-textarea"
                    rows={4}
                    value={rawPrompt}
                    onChange={(e) => setRawPrompt(e.target.value)}
                    placeholder="Here's the part, the quantity, and the date it has to land..."
                    aria-label="Describe parts or paste BOM rows"
                  />
                  <button
                    type="submit"
                    className="desk-send-btn"
                    disabled={!user || user.role === "supplier" || busy}
                    aria-label="Submit requisition"
                    title={
                      !user
                        ? "Sign in first"
                        : user.role === "supplier"
                          ? "Switch to Buyer or Admin to submit"
                          : "Submit requisition"
                    }
                  >
                    <ArrowUp size={18} aria-hidden="true" />
                  </button>
                </div>
              </form>
            </section>

            {/* Live 9-Stage Pipeline & Order Actions */}
            <section className="pipeline-card" aria-label="Live requisition pipeline">
              {orders.length > 0 ? (
                <div className="pipeline-order-tabs">
                  {orders.slice(0, 5).map((ord) => (
                    <button
                      key={ord.id}
                      type="button"
                      className={`wd-ctrl-btn${activeOrder?.id === ord.id ? " wd-ctrl-play" : ""}`}
                      onClick={() => refreshOrders(ord.id)}
                    >
                      {ord.reference_code} · {ord.stage}
                    </button>
                  ))}
                </div>
              ) : null}

              {!activeOrder ? (
                <div className="pipeline-empty">
                  <Sparkles size={22} aria-hidden="true" />
                  <h3>No active requisition selected</h3>
                  <p>
                    Sign in as Demo Buyer and submit a requisition on the left to watch all 9 stages
                    run against the live database.
                  </p>
                </div>
              ) : (
                <div className="pipeline-detail">
                  <div className="pipeline-head">
                    <div>
                      <span className="wd-preview-badge">{activeOrder.reference_code}</span>
                      <h3>
                        {activeOrder.vessel_name} → {activeOrder.destination_port}
                      </h3>
                      <p className="wd-label">{activeOrder.status_detail}</p>
                    </div>
                    <span className="wd-preview-status">{activeOrder.stage}</span>
                  </div>

                  <div className="pipeline-stages">
                    {STAGES.map((st, idx) => (
                      <div
                        key={st}
                        className={`pipeline-step${idx < activeStageIdx ? " is-done" : ""}${idx === activeStageIdx ? " is-current" : ""}`}
                      >
                        <span className="pipeline-step-dot">
                          {idx < activeStageIdx ? <Check size={12} /> : idx + 1}
                        </span>
                        <span>{st}</span>
                      </div>
                    ))}
                  </div>

                  {/* Stage-Specific Real Actions */}
                  <div className="pipeline-actions">
                    {activeOrder.stage === "REQUEST" && (
                      <button
                        type="button"
                        className="button-primary"
                        disabled={busy || user?.role === "supplier"}
                        onClick={() =>
                          runAction(
                            () => api.verifyRequisition(activeOrder.id),
                            "Specifications and quantities verified.",
                          )
                        }
                      >
                        <ClipboardCheck size={16} aria-hidden="true" /> Run VERIFY check
                      </button>
                    )}

                    {activeOrder.stage === "VERIFY" && (
                      <button
                        type="button"
                        className="button-primary"
                        disabled={busy || user?.role === "supplier"}
                        onClick={() =>
                          runAction(
                            () => api.matchSuppliers(activeOrder.id),
                            "Matched port suppliers and sent RFQs.",
                          )
                        }
                      >
                        <Search size={16} aria-hidden="true" /> MATCH port suppliers &amp; send RFQs
                      </button>
                    )}

                    {(activeOrder.stage === "MATCH" || activeOrder.stage === "COMPARE") && (
                      <div className="pipeline-quote-box">
                        <h4>
                          <Scale size={15} aria-hidden="true" /> Supplier Quotation{" "}
                          {user?.role === "buyer" ? "(Switch to Demo Supplier to quote)" : ""}
                        </h4>
                        {user?.role !== "buyer" ? (
                          <div className="pipeline-inline-form">
                            <input
                              className="text-input"
                              type="number"
                              value={quoteUnitPrice}
                              onChange={(e) => setQuoteUnitPrice(e.target.value)}
                              placeholder="Subtotal USD"
                              aria-label="Subtotal USD"
                            />
                            <input
                              className="text-input"
                              type="number"
                              value={quoteShipping}
                              onChange={(e) => setQuoteShipping(e.target.value)}
                              placeholder="Shipping USD"
                              aria-label="Shipping USD"
                            />
                            <input
                              className="text-input"
                              type="number"
                              value={quoteLeadDays}
                              onChange={(e) => setQuoteLeadDays(e.target.value)}
                              placeholder="Lead days"
                              aria-label="Lead time days"
                            />
                            <button
                              type="button"
                              className="button-primary"
                              disabled={busy}
                              onClick={() =>
                                runAction(
                                  () =>
                                    api.submitQuote(activeOrder.id, {
                                      unitPriceTotal: Number(quoteUnitPrice),
                                      shippingCost: Number(quoteShipping),
                                      leadTimeDays: Number(quoteLeadDays),
                                      availabilityStatus: "In stock",
                                      notes: quoteNotes,
                                    }),
                                  "Supplier quotation submitted.",
                                )
                              }
                            >
                              Submit quote
                            </button>
                          </div>
                        ) : null}

                        {activeOrder.quotes.length > 0 ? (
                          <div className="wd-compare-table">
                            <div className="wd-compare-head">
                              <span>Supplier</span>
                              <span>Total</span>
                              <span>Action</span>
                            </div>
                            {activeOrder.quotes.map((q) => (
                              <div className="wd-compare-row" key={q.id}>
                                <span>
                                  {q.supplier_name} ({q.lead_time_days}d)
                                </span>
                                <strong>${q.total_price}</strong>
                                <button
                                  type="button"
                                  className="wd-ctrl-btn wd-ctrl-play"
                                  disabled={busy || user?.role === "supplier"}
                                  onClick={() =>
                                    runAction(
                                      () => api.approveQuote(activeOrder.id, q.id),
                                      `Approved quote from ${q.supplier_name}.`,
                                    )
                                  }
                                >
                                  Approve
                                </button>
                              </div>
                            ))}
                          </div>
                        ) : null}
                      </div>
                    )}

                    {activeOrder.stage === "APPROVE" && (
                      <div className="pipeline-pay-box">
                        {!pendingPayment ? (
                          <button
                            type="button"
                            className="button-primary"
                            disabled={busy || user?.role === "supplier"}
                            onClick={async () => {
                              setBusy(true);
                              try {
                                const res = await api.initiatePayment(activeOrder.id);
                                setPendingPayment({
                                  paymentId: res.paymentId,
                                  provider: res.provider,
                                  providerRef: res.providerRef,
                                  signature: res.signature,
                                  amountCents: res.amountCents,
                                });
                                setFeedback({
                                  type: "ok",
                                  text: `Payment intent ${res.providerRef} (${res.provider}) created. Confirm server-side verification.`,
                                });
                              } catch (err) {
                                setFeedback({
                                  type: "err",
                                  text: err instanceof Error ? err.message : "Payment init failed",
                                });
                              } finally {
                                setBusy(false);
                              }
                            }}
                          >
                            <CreditCard size={16} aria-hidden="true" /> Initiate Payment
                          </button>
                        ) : (
                          <button
                            type="button"
                            className="button-primary"
                            disabled={busy}
                            onClick={() =>
                              runAction(async () => {
                                await api.verifyPayment(
                                  activeOrder.id,
                                  pendingPayment.paymentId,
                                  pendingPayment.signature,
                                );
                                setPendingPayment(null);
                              }, "Payment verified server-side.")
                            }
                          >
                            <ShieldCheck size={16} aria-hidden="true" /> Verify{" "}
                            {pendingPayment.provider.toUpperCase()} Payment ($
                            {(pendingPayment.amountCents / 100).toFixed(2)})
                          </button>
                        )}
                      </div>
                    )}

                    {activeOrder.stage === "PAY" && (
                      <button
                        type="button"
                        className="button-primary"
                        disabled={busy || user?.role === "buyer"}
                        onClick={() =>
                          runAction(
                            () =>
                              api.recordCheck(activeOrder.id, {
                                packingListOk: true,
                                certificatesOk: true,
                                quantityOk: true,
                                notes: "4 sealed crates verified",
                              }),
                            "Quality and paperwork passed.",
                          )
                        }
                      >
                        <FileSpreadsheet size={16} aria-hidden="true" />{" "}
                        {user?.role === "buyer"
                          ? "Switch to Demo Supplier to run CHECK"
                          : "Pass Quality & Paperwork CHECK"}
                      </button>
                    )}

                    {activeOrder.stage === "CHECK" && (
                      <button
                        type="button"
                        className="button-primary"
                        disabled={busy || user?.role === "buyer"}
                        onClick={() =>
                          runAction(
                            () =>
                              api.dispatchShipment(activeOrder.id, {
                                carrier: "Reoship Port Launch",
                                status: "launch_en_route",
                              }),
                            "Shipment dispatched and tracking active.",
                          )
                        }
                      >
                        <Truck size={16} aria-hidden="true" />{" "}
                        {user?.role === "buyer"
                          ? "Switch to Demo Supplier to SHIP"
                          : "Dispatch & Track SHIP"}
                      </button>
                    )}

                    {activeOrder.stage === "SHIP" && (
                      <div className="pipeline-inline-form">
                        <input
                          className="text-input"
                          value={podSigner}
                          onChange={(e) => setPodSigner(e.target.value)}
                          placeholder="Signed by (e.g. Chief Officer)"
                          aria-label="Proof of delivery signer"
                        />
                        <input
                          className="text-input"
                          value={podNotes}
                          onChange={(e) => setPodNotes(e.target.value)}
                          placeholder="Delivery notes"
                          aria-label="Delivery notes"
                        />
                        <button
                          type="button"
                          className="button-primary"
                          disabled={busy || user?.role === "supplier"}
                          onClick={() =>
                            runAction(
                              () =>
                                api.confirmDelivery(activeOrder.id, {
                                  signedBy: podSigner,
                                  notes: podNotes,
                                }),
                              "Delivery confirmed and order closed.",
                            )
                          }
                        >
                          <PackageCheck size={16} aria-hidden="true" /> Confirm DELIVER
                        </button>
                      </div>
                    )}

                    {activeOrder.stage === "DELIVER" && (
                      <div className="wd-approved-banner">
                        <Ship size={16} aria-hidden="true" />
                        Order closed · Tracking {activeOrder.shipment?.tracking_number} · Signed by{" "}
                        {activeOrder.shipment?.pod_signed_by}
                      </div>
                    )}
                  </div>

                  {/* Items & Activity Log */}
                  <div className="pipeline-meta-split">
                    <div>
                      <h4>Line items ({activeOrder.items.length})</h4>
                      <div className="wd-item-list">
                        {activeOrder.items.map((it) => (
                          <div className="wd-item" key={it.id}>
                            <span>
                              {it.part_number ? `${it.part_number} · ` : ""}
                              {it.description}
                            </span>
                            <span className="wd-qty">
                              {it.quantity} {it.unit}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                    <div>
                      <h4>Activity history</h4>
                      <div className="pipeline-log">
                        {activeOrder.activities.slice(0, 5).map((act) => (
                          <div className="pipeline-log-row" key={act.id}>
                            <strong>{act.to_stage}</strong>
                            <span>{act.action}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </section>
          </div>
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}
