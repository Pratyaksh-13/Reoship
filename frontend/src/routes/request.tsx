import { useCallback, useEffect, useState, type ChangeEvent, type FormEvent } from "react";
import { Link, createFileRoute, useNavigate } from "@tanstack/react-router";
import {
  ArrowUp,
  Check,
  ClipboardCheck,
  CreditCard,
  FileSpreadsheet,
  Lock,
  LogOut,
  PackageCheck,
  Paperclip,
  Scale,
  Search,
  Ship,
  ShieldCheck,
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
      { title: "Workspace | Reoship" },
      {
        name: "description",
        content: "Approved Reoship marine procurement workspace.",
      },
    ],
  }),
  component: RequestWorkspacePage,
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

function RequestWorkspacePage() {
  const navigate = useNavigate();
  const [user, setUser] = useState<AuthUser | null>(null);
  const [loadingAuth, setLoadingAuth] = useState(true);

  const [sourceMode, setSourceMode] = useState<"text" | "bom" | "plm">("text");
  const [vesselName, setVesselName] = useState("");
  const [destinationPort, setDestinationPort] = useState("");
  const [eta, setEta] = useState("");
  const [requiredDeliveryDate, setRequiredDeliveryDate] = useState("");
  const [rawPrompt, setRawPrompt] = useState("");
  const [attachment, setAttachment] = useState<{
    filename: string;
    mimeType: string;
    contentBase64: string;
  } | null>(null);

  const [orders, setOrders] = useState<RequisitionDetail[]>([]);
  const [activeOrder, setActiveOrder] = useState<RequisitionDetail | null>(null);
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState<{ type: "ok" | "err"; text: string } | null>(null);

  const [quoteUnitPrice, setQuoteUnitPrice] = useState("");
  const [quoteShipping, setQuoteShipping] = useState("");
  const [quoteLeadDays, setQuoteLeadDays] = useState("");
  const [podSigner, setPodSigner] = useState("");
  const [podNotes, setPodNotes] = useState("");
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
        if (me && me.approved !== false) {
          setUser(me);
          void refreshOrders();
        } else {
          setUser(null);
        }
      })
      .catch(() => setUser(null))
      .finally(() => setLoadingAuth(false));
  }, [refreshOrders]);

  async function handleLogout() {
    await api.logout().catch(() => {});
    window.localStorage.removeItem("reoship_token");
    setUser(null);
    void navigate({ to: "/login" });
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
      setFeedback({ type: "ok", text: `Attached ${file.name}` });
    } catch (err) {
      setFeedback({ type: "err", text: err instanceof Error ? err.message : "File read failed" });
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
      setRawPrompt("");
      setFeedback({ type: "ok", text: `Requisition ${requisition.reference_code} created.` });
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

  if (loadingAuth) {
    return (
      <div className="min-h-screen flex flex-col stitch-scope">
        <SiteHeader />
        <main className="flex-1 flex items-center justify-center p-8">
          <p className="font-mono text-mono-sm text-light-on-surface-variant">Checking access…</p>
        </main>
        <SiteFooter />
      </div>
    );
  }

  if (!user) {
    return (
      <div className="min-h-screen flex flex-col stitch-scope bg-light-surface-container-low">
        <SiteHeader />
        <main className="flex-1 flex items-center justify-center px-page-margin py-16">
          <div className="w-full max-w-md rounded-xl border border-light-outline-variant bg-light-background p-8 flex flex-col gap-5 text-center shadow-sm">
            <span className="mx-auto inline-flex h-12 w-12 items-center justify-center rounded-full bg-light-surface-container-low text-light-primary">
              <Lock className="w-5 h-5" aria-hidden="true" />
            </span>
            <div className="flex flex-col gap-1.5">
              <h1 className="font-display text-headline-md text-light-on-surface">
                Approved access required
              </h1>
              <p className="font-body text-body-sm text-light-on-surface-variant">
                Sign in with an approved account to use the live workspace. Waitlisted users will
                receive access once reviewed.
              </p>
            </div>
            <div className="flex flex-col gap-2.5">
              <Link
                to="/login"
                className="inline-flex items-center justify-center rounded-full bg-dark-secondary-container px-5 py-2.5 font-label text-label-lg text-dark-on-secondary-container hover:opacity-90"
              >
                Sign in
              </Link>
              <Link
                to="/waitlist"
                className="inline-flex items-center justify-center rounded-full border border-light-outline-variant px-5 py-2.5 font-label text-label-lg text-light-on-surface hover:bg-light-surface-container-low"
              >
                Join the waitlist
              </Link>
              <Link
                to="/workspace"
                className="pt-1 font-mono text-mono-xs text-light-primary hover:underline"
              >
                Preview interactive demo →
              </Link>
            </div>
          </div>
        </main>
        <SiteFooter />
      </div>
    );
  }

  const activeStageIdx = activeOrder ? STAGES.indexOf(activeOrder.stage) : -1;

  return (
    <div className="min-h-screen flex flex-col text-foreground">
      <SiteHeader />
      <main className="request-page flex-1">
        <div className="site-container">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-6">
            <div>
              <span className="eyebrow">Live workspace</span>
              <h1 className="request-title">Procurement Desk</h1>
            </div>
            <div className="flex items-center gap-3">
              <span className="font-mono text-mono-xs text-light-on-surface-variant">
                {user.email} · {user.role}
              </span>
              <button type="button" className="wd-ctrl-btn" onClick={handleLogout}>
                <LogOut size={14} aria-hidden="true" /> Sign out
              </button>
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
            <section className="desk-card" aria-label="New requisition">
              <div className="desk-head">
                <span className="desk-dot-label">
                  <span className="desk-green-dot" aria-hidden="true" />
                  New request
                </span>
                <span className="desk-status-tag">{activeOrder ? "Active" : "Draft"}</span>
              </div>
              <form onSubmit={handleCreateRequisition} className="desk-body">
                <div className="desk-meta-grid">
                  <div>
                    <label htmlFor="req-vessel">Vessel</label>
                    <input
                      id="req-vessel"
                      className="text-input"
                      value={vesselName}
                      onChange={(e) => setVesselName(e.target.value)}
                      placeholder="MV Ocean Crest"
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
                      placeholder="Singapore"
                      required
                    />
                  </div>
                  <div>
                    <label htmlFor="req-eta">ETA</label>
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

                <label className="desk-pill justify-self-start">
                  <Paperclip size={13} className="inline mr-1" aria-hidden="true" />
                  Upload BOM (.csv/.xlsx/.pdf)
                  <input
                    type="file"
                    accept=".csv,.xlsx,.pdf,.txt"
                    className="sr-only"
                    onChange={handleFileSelect}
                  />
                </label>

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
                    placeholder="Part number, description, quantity (one per line)…"
                    aria-label="Line items"
                  />
                  <button
                    type="submit"
                    className="desk-send-btn"
                    disabled={user.role === "supplier" || busy}
                    aria-label="Submit requisition"
                  >
                    <ArrowUp size={18} aria-hidden="true" />
                  </button>
                </div>
              </form>
            </section>

            <section className="pipeline-card" aria-label="Active orders">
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
                  <h3>No active requisitions</h3>
                  <p>Submit a requisition to begin the 9-stage workflow.</p>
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

                  <div className="pipeline-actions">
                    {activeOrder.stage === "REQUEST" && user.role !== "supplier" && (
                      <button
                        type="button"
                        className="button-primary"
                        disabled={busy}
                        onClick={() =>
                          runAction(() => api.verifyRequisition(activeOrder.id), "Verified.")
                        }
                      >
                        <ClipboardCheck size={16} aria-hidden="true" /> Run Verify
                      </button>
                    )}

                    {activeOrder.stage === "VERIFY" && user.role !== "supplier" && (
                      <button
                        type="button"
                        className="button-primary"
                        disabled={busy}
                        onClick={() =>
                          runAction(() => api.matchSuppliers(activeOrder.id), "Suppliers matched.")
                        }
                      >
                        <Search size={16} aria-hidden="true" /> Match Suppliers
                      </button>
                    )}

                    {(activeOrder.stage === "MATCH" || activeOrder.stage === "COMPARE") && (
                      <div className="pipeline-quote-box">
                        <h4>
                          <Scale size={15} aria-hidden="true" /> Quotes
                        </h4>
                        {user.role !== "buyer" && (
                          <div className="pipeline-inline-form">
                            <input
                              className="text-input"
                              type="number"
                              value={quoteUnitPrice}
                              onChange={(e) => setQuoteUnitPrice(e.target.value)}
                              placeholder="Subtotal USD"
                            />
                            <input
                              className="text-input"
                              type="number"
                              value={quoteShipping}
                              onChange={(e) => setQuoteShipping(e.target.value)}
                              placeholder="Shipping USD"
                            />
                            <input
                              className="text-input"
                              type="number"
                              value={quoteLeadDays}
                              onChange={(e) => setQuoteLeadDays(e.target.value)}
                              placeholder="Lead days"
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
                                    }),
                                  "Quote submitted.",
                                )
                              }
                            >
                              Submit quote
                            </button>
                          </div>
                        )}
                        {activeOrder.quotes.map((q) => (
                          <div className="wd-compare-row" key={q.id}>
                            <span>
                              {q.supplier_name} ({q.lead_time_days}d)
                            </span>
                            <strong>${q.total_price}</strong>
                            {user.role !== "supplier" ? (
                              <button
                                type="button"
                                className="wd-ctrl-btn wd-ctrl-play"
                                disabled={busy}
                                onClick={() =>
                                  runAction(
                                    () => api.approveQuote(activeOrder.id, q.id),
                                    "Quote approved.",
                                  )
                                }
                              >
                                Approve
                              </button>
                            ) : (
                              <span>{q.status}</span>
                            )}
                          </div>
                        ))}
                      </div>
                    )}

                    {activeOrder.stage === "APPROVE" && user.role !== "supplier" && (
                      !pendingPayment ? (
                        <button
                          type="button"
                          className="button-primary"
                          disabled={busy}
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
                            }, "Payment verified.")
                          }
                        >
                          <ShieldCheck size={16} aria-hidden="true" /> Verify Payment ($
                          {(pendingPayment.amountCents / 100).toFixed(2)})
                        </button>
                      )
                    )}

                    {activeOrder.stage === "PAY" && user.role !== "buyer" && (
                      <button
                        type="button"
                        className="button-primary"
                        disabled={busy}
                        onClick={() =>
                          runAction(
                            () =>
                              api.recordCheck(activeOrder.id, {
                                packingListOk: true,
                                certificatesOk: true,
                                quantityOk: true,
                              }),
                            "Quality check passed.",
                          )
                        }
                      >
                        <FileSpreadsheet size={16} aria-hidden="true" /> Pass Quality Check
                      </button>
                    )}

                    {activeOrder.stage === "CHECK" && user.role !== "buyer" && (
                      <button
                        type="button"
                        className="button-primary"
                        disabled={busy}
                        onClick={() =>
                          runAction(
                            () =>
                              api.dispatchShipment(activeOrder.id, {
                                carrier: "Reoship Port Launch",
                                status: "launch_en_route",
                              }),
                            "Shipment dispatched.",
                          )
                        }
                      >
                        <Truck size={16} aria-hidden="true" /> Dispatch Shipment
                      </button>
                    )}

                    {activeOrder.stage === "SHIP" && user.role !== "supplier" && (
                      <div className="pipeline-inline-form">
                        <input
                          className="text-input"
                          value={podSigner}
                          onChange={(e) => setPodSigner(e.target.value)}
                          placeholder="Signed by"
                        />
                        <input
                          className="text-input"
                          value={podNotes}
                          onChange={(e) => setPodNotes(e.target.value)}
                          placeholder="Notes"
                        />
                        <button
                          type="button"
                          className="button-primary"
                          disabled={busy}
                          onClick={() =>
                            runAction(
                              () =>
                                api.confirmDelivery(activeOrder.id, {
                                  signedBy: podSigner,
                                  notes: podNotes,
                                }),
                              "Delivery confirmed.",
                            )
                          }
                        >
                          <PackageCheck size={16} aria-hidden="true" /> Confirm Delivery
                        </button>
                      </div>
                    )}

                    {activeOrder.stage === "DELIVER" && (
                      <div className="wd-approved-banner">
                        <Ship size={16} aria-hidden="true" />
                        Delivered · {activeOrder.shipment?.tracking_number} · Signed by{" "}
                        {activeOrder.shipment?.pod_signed_by}
                      </div>
                    )}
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
