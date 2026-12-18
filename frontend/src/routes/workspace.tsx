import { useEffect, useMemo, useState, type FormEvent } from "react";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import {
  Anchor,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Check,
  CheckCircle2,
  ClipboardCheck,
  CreditCard,
  FileCheck2,
  LogOut,
  PackageCheck,
  RotateCcw,
  Scale,
  Search,
  ShieldCheck,
  Ship,
  Sparkles,
  Truck,
} from "lucide-react";

import { SiteFooter, SiteHeader } from "@/components/reoship-site";
import {
  buildPlan,
  defaultRequest,
  money,
  REQUEST_PRESETS,
  type PlanRequest,
  type RequestSourceMode,
} from "@/lib/sample-plan";

export const Route = createFileRoute("/workspace")({
  head: () => ({
    meta: [
      { title: "Workspace | Reoship" },
      {
        name: "description",
        content:
          "Interactive 10-stage marine procurement prototype from initial request to confirmed delivery.",
      },
    ],
  }),
  component: WorkspacePage,
});

const STAGES = [
  { key: "Request", Icon: Sparkles },
  { key: "Verify", Icon: ShieldCheck },
  { key: "Match", Icon: Search },
  { key: "Compare", Icon: Scale },
  { key: "Approve", Icon: FileCheck2 },
  { key: "Pay", Icon: CreditCard },
  { key: "Inspect", Icon: ClipboardCheck },
  { key: "Ship", Icon: Ship },
  { key: "Track", Icon: Truck },
  { key: "Delivered", Icon: PackageCheck },
] as const;

const MODE_LABELS: Array<{ id: RequestSourceMode; label: string }> = [
  { id: "plm", label: "from your PLM" },
  { id: "bom", label: "paste or upload BOM" },
  { id: "text", label: "just type it" },
];

const INSPECTION_CHECKS = [
  { id: "qty", label: "Quantity count verified against manifest" },
  { id: "spec", label: "OEM part numbers, spec & stenciled labels" },
  { id: "cert", label: "EN 361, OCIMF & ISO certificates attached" },
  { id: "seal", label: "Tamper-evident crate seals & export packing" },
] as const;

const TRACK_MILESTONES = [
  { id: "origin", time: "Day 1 · 09:20", label: "Dispatched from bonded warehouse" },
  { id: "customs", time: "Day 2 · 11:45", label: "Export & port customs pre-cleared" },
  { id: "berth", time: "Day 3 · 14:15", label: "Arrived at port terminal gate" },
  { id: "vessel", time: "Day 3 · 16:40", label: "Barge launch & onboard deck handoff" },
] as const;

const inputClass =
  "w-full rounded-lg border border-light-outline-variant bg-light-background px-3 py-2 font-body text-body-md text-light-on-surface focus:border-dark-secondary-container focus:outline-none";

function WorkspacePage() {
  const navigate = useNavigate();
  const [user, setUser] = useState<string | null>(null);
  const [authChecked, setAuthChecked] = useState(false);

  const [draft, setDraft] = useState<PlanRequest>(defaultRequest);
  const [req, setReq] = useState<PlanRequest>(defaultRequest);
  const [stage, setStage] = useState(0);
  const [pick, setPick] = useState<number | null>(null);

  // Interactive prototype state across downstream stages
  const [certConfirmed, setCertConfirmed] = useState(false);
  const [payMethod, setPayMethod] = useState<"escrow" | "net15">("escrow");
  const [checkedItems, setCheckedItems] = useState<Record<string, boolean>>({
    qty: true,
    spec: true,
    cert: false,
    seal: false,
  });
  const [trackIndex, setTrackIndex] = useState(2);
  const [completedStages, setCompletedStages] = useState<number[]>([]);

  useEffect(() => {
    let saved: string | null = null;
    try {
      saved = window.sessionStorage.getItem("reoship-sample-user");
    } catch {
      saved = null;
    }
    if (!saved) {
      void navigate({ to: "/login" });
      return;
    }
    setUser(saved);
    setAuthChecked(true);
  }, [navigate]);

  const plan = useMemo(() => buildPlan(req), [req]);
  const chosenIndex = pick ?? plan.recommended;
  const q = plan.quotes[chosenIndex]!;
  const rec = plan.quotes[plan.recommended]!;
  const lowest = plan.quotes[plan.lowestCostIndex]!;
  const n = plan.items.length;
  const units = plan.items.reduce((sum, item) => sum + item.qty, 0);
  const maxReached = Math.max(stage, ...completedStages, 0);
  const allInspected = INSPECTION_CHECKS.every((c) => checkedItems[c.id]);

  function applyPreset(mode: RequestSourceMode) {
    const preset = REQUEST_PRESETS[mode];
    setDraft(preset);
    setReq(preset);
    setPick(null);
  }

  function syncDraftToPlan() {
    setReq(draft);
    setPick(null);
  }

  function advanceStage(fromStage: number) {
    if (fromStage === 0) {
      setReq(draft);
    }
    setCompletedStages((prev) => (prev.includes(fromStage) ? prev : [...prev, fromStage]));
    setStage(Math.min(fromStage + 1, STAGES.length - 1));
  }

  function resetPrototype() {
    setDraft(defaultRequest);
    setReq(defaultRequest);
    setStage(0);
    setPick(null);
    setCertConfirmed(false);
    setPayMethod("escrow");
    setCheckedItems({ qty: true, spec: true, cert: false, seal: false });
    setTrackIndex(2);
    setCompletedStages([]);
  }

  function signOut() {
    try {
      window.sessionStorage.removeItem("reoship-sample-user");
    } catch {
      // Ignore storage blocks
    }
    void navigate({ to: "/login" });
  }

  if (!authChecked || !user) {
    return (
      <div className="min-h-screen flex flex-col stitch-scope bg-light-surface-container-low">
        <SiteHeader />
        <main className="flex-1 flex items-center justify-center p-8">
          <p className="font-mono text-mono-sm text-light-on-surface-variant">
            Loading buyer workspace…
          </p>
        </main>
        <SiteFooter />
      </div>
    );
  }

  const stageMeta = [
    {
      title: "Request",
      subtitle: `${n} line items (${units} units) for ${req.vessel}, delivering to ${req.port} by ${req.delivery}.`,
      aiTitle: "Intake parsed from buyer brief",
      aiText: `Detected ${n} marine procurement lines (${units} total units). I'll validate HS codes, cold-chain/safety certifications, and port cutoffs next.`,
      suggestions: [
        {
          label: "Submit & run verification",
          primary: true,
          onClick: () => advanceStage(0),
        },
        {
          label: "Load cold-chain BOM sample",
          primary: false,
          onClick: () => applyPreset("bom"),
        },
      ],
    },
    {
      title: "Verify",
      subtitle:
        "Each line is checked against technical specs, marine certifications, and port rules.",
      aiTitle: "1 compliance check recommended",
      aiText: certConfirmed
        ? `All ${n} lines verified with EN 361 / ISO specs locked. Ready to match vetted suppliers serving ${req.port}.`
        : `All ${n} lines map to standard marine SKUs. Suggestion: confirm EN 361 fall-arrest certification for safety harnesses before RFQ dispatch.`,
      suggestions: [
        ...(!certConfirmed
          ? [
              {
                label: "Confirm EN 361 & verify all",
                primary: true,
                onClick: () => {
                  setCertConfirmed(true);
                  advanceStage(1);
                },
              },
            ]
          : []),
        {
          label: certConfirmed ? "Continue to supplier match" : "Accept verification",
          primary: certConfirmed,
          onClick: () => advanceStage(1),
        },
      ],
    },
    {
      title: "Match",
      subtitle: `Matched ${plan.quotes.length} vetted maritime suppliers able to fulfill all ${n} lines for ${req.port}.`,
      aiTitle: `${rec.name} ranked #1 fit`,
      aiText: `${rec.name} holds bonded stock in ${rec.city} with ${rec.rel}% on-time reliability and a ${rec.lead}-day lead time—cutting port delay risk.`,
      suggestions: [
        {
          label: "Request & normalize quotes",
          primary: true,
          onClick: () => advanceStage(2),
        },
      ],
    },
    {
      title: "Compare",
      subtitle:
        "Compare true landed cost (goods, freight, port handling & duties). Click any row to select.",
      aiTitle: `Recommend ${rec.name} (${money(rec.total)} landed)`,
      aiText: `${rec.name} delivers on time in ${rec.lead} days with ${rec.rel}% reliability. ${lowest.id !== rec.id ? `${lowest.name} is ${money(rec.total - lowest.total)} cheaper on goods but misses or crowds the ${plan.days}-day berth cutoff.` : "It is also the lowest landed total."}`,
      suggestions: [
        {
          label: `Approve AI pick (${rec.name})`,
          primary: true,
          onClick: () => {
            setPick(plan.recommended);
            advanceStage(3);
          },
        },
        ...(lowest.id !== rec.id
          ? [
              {
                label: `Switch to lowest (${money(lowest.total)})`,
                primary: false,
                onClick: () => setPick(plan.lowestCostIndex),
              },
            ]
          : []),
      ],
    },
    {
      title: "Approve",
      subtitle: `Single consolidated PO summary for ${q.name} delivering to ${req.vessel}.`,
      aiTitle: `Buffer check: ${Math.max(0, plan.days - q.lead - 1)} days before ETA`,
      aiText: `Approving now locks the ${money(q.total)} landed quote and reserves barge slot allocation at ${req.port}.`,
      suggestions: [
        {
          label: `Approve PO (${money(q.total)})`,
          primary: true,
          onClick: () => advanceStage(4),
        },
      ],
    },
    {
      title: "Pay",
      subtitle: `One consolidated payment of ${money(q.total)} settles supplier, ocean/port freight, and customs.`,
      aiTitle: "Escrow protection recommended",
      aiText:
        payMethod === "escrow"
          ? `Reoship Escrow holds ${money(q.total)} and auto-releases to ${q.name}, carrier, and customs broker only after inspection passes.`
          : `Net-15 fleet credit terms selected; funds settle post-delivery reconciliation.`,
      suggestions: [
        {
          label: payMethod === "escrow" ? "Pay into Reoship Escrow" : "Confirm Net-15 settlement",
          primary: true,
          onClick: () => advanceStage(5),
        },
        {
          label: payMethod === "escrow" ? "Switch to Net-15 terms" : "Use Reoship Escrow",
          primary: false,
          onClick: () => setPayMethod((m) => (m === "escrow" ? "net15" : "escrow")),
        },
      ],
    },
    {
      title: "Inspect",
      subtitle: `Pre-shipment inspection at ${q.name} (${q.city}) before export seal & dispatch.`,
      aiTitle: allInspected ? "All 4 QC gates passed" : "2 inspection gates pending sign-off",
      aiText: allInspected
        ? "Quantity, OEM labels, certificates, and crate seals are verified. Ready for port dispatch."
        : "Suggestion: verify certificates and lock tamper-evident crate seals so customs pre-clearance clears without hold.",
      suggestions: [
        ...(!allInspected
          ? [
              {
                label: "Verify all & lock crate seals",
                primary: true,
                onClick: () => {
                  setCheckedItems({ qty: true, spec: true, cert: true, seal: true });
                  advanceStage(6);
                },
              },
            ]
          : []),
        {
          label: allInspected ? "Dispatch shipment" : "Approve current checks",
          primary: allInspected,
          onClick: () => advanceStage(6),
        },
      ],
    },
    {
      title: "Ship",
      subtitle: `${units} units dispatched from ${q.city} bound for ${req.port} (${req.vessel}).`,
      aiTitle: "Customs pre-filed ahead of vessel ETA",
      aiText: `HS codes (${plan.items.map((i) => i.hsCode).join(", ")}) and digital bill of lading are pre-cleared at ${req.port} terminal gate.`,
      suggestions: [
        {
          label: "Activate live vessel tracking",
          primary: true,
          onClick: () => advanceStage(7),
        },
      ],
    },
    {
      title: "Track",
      subtitle: `Live corridor telemetry for ${req.vessel} arriving at ${req.port} (${req.eta}).`,
      aiTitle:
        trackIndex >= TRACK_MILESTONES.length - 1
          ? "Vessel handoff complete"
          : "On schedule · No berth delays",
      aiText: `Customs released at ${req.port}. ${trackIndex < TRACK_MILESTONES.length - 1 ? "Next step: confirm barge transfer and Chief Officer dock signature." : "Ready to finalize Proof of Delivery."}`,
      suggestions: [
        ...(trackIndex < TRACK_MILESTONES.length - 1
          ? [
              {
                label: "Simulate next transit milestone",
                primary: false,
                onClick: () => setTrackIndex((i) => Math.min(i + 1, TRACK_MILESTONES.length - 1)),
              },
            ]
          : []),
        {
          label: "Confirm vessel delivery",
          primary: true,
          onClick: () => {
            setTrackIndex(TRACK_MILESTONES.length - 1);
            advanceStage(8);
          },
        },
      ],
    },
    {
      title: "Delivered",
      subtitle: `Confirmed onboard delivery to ${req.vessel} at ${req.port}. Three-way match filed.`,
      aiTitle: "Procurement cycle automated end-to-end",
      aiText: `Order completed at ${money(q.total)} with ${q.name}. Escrow released, inventory synced, and all ${n} line items reconciled with zero manual chases.`,
      suggestions: [
        {
          label: "Start a new request",
          primary: true,
          onClick: resetPrototype,
        },
      ],
    },
  ];

  const current = stageMeta[stage]!;
  const progressPct = Math.round(((stage + 1) / STAGES.length) * 100);

  return (
    <div className="min-h-screen flex flex-col stitch-scope bg-light-surface-container-low text-light-on-surface">
      <SiteHeader />

      <main className="flex-1">
        {/* Top Workspace Banner */}
        <section className="border-b border-light-outline-variant bg-light-background">
          <div className="max-w-7xl mx-auto px-4 sm:px-page-margin py-6 sm:py-8 flex flex-col gap-5">
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
              <div className="flex flex-col gap-1.5">
                <span className="inline-flex items-center gap-2 font-mono text-mono-xs uppercase tracking-wider text-light-primary">
                  <span className="w-2 h-2 rounded-full bg-success" aria-hidden="true" />
                  Reoship Workspace · Sample Procurement Prototype
                </span>
                <h1 className="font-display text-headline-lg-mobile md:text-headline-lg text-light-on-surface">
                  Tell Reoship what you need and by when.
                </h1>
                <p className="font-body text-body-md text-light-on-surface-variant max-w-2xl">
                  Explore the complete 10-stage procurement flow after login—with AI-generated
                  recommendations and suggested actions at every step.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2.5">
                <span className="inline-flex items-center gap-2 rounded-full border border-light-outline-variant bg-light-surface-container-low px-3.5 py-1.5 font-mono text-mono-xs text-light-on-surface">
                  <Anchor className="w-3.5 h-3.5 text-light-primary" aria-hidden="true" />
                  {req.vessel} · {req.port}
                </span>
                <button
                  type="button"
                  onClick={resetPrototype}
                  className="inline-flex items-center gap-1.5 rounded-full border border-light-outline-variant bg-light-background px-3 py-1.5 font-mono text-mono-xs text-light-on-surface-variant hover:text-light-on-surface cursor-pointer"
                >
                  <RotateCcw className="w-3 h-3" aria-hidden="true" />
                  Reset flow
                </button>
                <button
                  type="button"
                  onClick={signOut}
                  className="inline-flex items-center gap-1.5 rounded-full border border-light-outline-variant bg-light-background px-3 py-1.5 font-mono text-mono-xs text-light-primary hover:bg-light-surface-container cursor-pointer"
                >
                  <LogOut className="w-3 h-3" aria-hidden="true" />
                  Sign out ({user})
                </button>
              </div>
            </div>

            {/* 10-Stage Interactive Stepper */}
            <div className="flex flex-col gap-2">
              <div className="flex items-center justify-between font-mono text-mono-xs text-light-on-surface-variant">
                <span>
                  Stage {stage + 1} of {STAGES.length} · {current.title}
                </span>
                <span className="tabular-nums">{progressPct}% complete</span>
              </div>
              <div className="w-full h-1.5 rounded-full bg-light-surface-container overflow-hidden">
                <div
                  className="h-full bg-dark-secondary-container transition-all duration-surface-enter ease-surface-enter"
                  style={{ width: `${progressPct}%` }}
                />
              </div>

              <ol
                className="flex items-center gap-2 overflow-x-auto pt-1 pb-1"
                aria-label="10 procurement workflow stages"
              >
                {STAGES.map(({ key, Icon }, index) => {
                  const isActive = index === stage;
                  const isDone = completedStages.includes(index) || index < stage;
                  return (
                    <li key={key} className="shrink-0">
                      <button
                        type="button"
                        onClick={() => setStage(index)}
                        aria-current={isActive ? "step" : undefined}
                        className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 font-mono text-mono-xs transition-all duration-state-change ease-state-change cursor-pointer whitespace-nowrap ${
                          isActive
                            ? "border-light-inverse-surface bg-light-inverse-surface text-light-inverse-on-surface shadow-sm"
                            : isDone
                              ? "border-success/40 bg-success/10 text-light-on-surface hover:bg-success/15"
                              : "border-light-outline-variant bg-light-background text-light-on-surface-variant hover:border-light-primary"
                        }`}
                      >
                        {isDone && !isActive ? (
                          <Check className="w-3.5 h-3.5 text-success" aria-hidden="true" />
                        ) : (
                          <Icon className="w-3.5 h-3.5" aria-hidden="true" />
                        )}
                        <span>
                          {String(index + 1).padStart(2, "0")} {key}
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ol>
            </div>
          </div>
        </section>

        {/* Main Split Workspace: Left Order Desk / Stage Detail + Right AI Copilot */}
        <section className="max-w-7xl mx-auto px-4 sm:px-page-margin py-8 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Primary Stage Card */}
          <div className="lg:col-span-8 flex flex-col gap-5">
            <div className="stitch-card rounded-xl border border-light-outline-variant bg-light-background overflow-hidden">
              <div className="bg-light-surface-container-low border-b border-light-outline-variant px-5 sm:px-6 py-4 flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <span className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-light-inverse-surface text-light-inverse-on-surface font-mono text-mono-xs">
                    {String(stage + 1).padStart(2, "0")}
                  </span>
                  <h2 className="font-display text-headline-md text-light-on-surface">
                    {current.title}
                  </h2>
                </div>
                <span className="rounded-full border border-light-outline-variant bg-light-background px-3 py-1 font-mono text-mono-xs text-light-primary">
                  {stage === 0 ? "Order Desk · Draft" : stage === 9 ? "Completed" : "Active"}
                </span>
              </div>

              <div className="p-5 sm:p-6 flex flex-col gap-5">
                <p className="font-body text-body-md text-light-on-surface-variant">
                  {current.subtitle}
                </p>

                {/* STAGE 1: REQUEST (Order Desk) */}
                {stage === 0 && (
                  <form
                    className="flex flex-col gap-4"
                    onSubmit={(e: FormEvent) => {
                      e.preventDefault();
                      advanceStage(0);
                    }}
                  >
                    <div className="flex flex-wrap items-center justify-center gap-2">
                      {MODE_LABELS.map((mode) => (
                        <button
                          key={mode.id}
                          type="button"
                          onClick={() => applyPreset(mode.id)}
                          className={`rounded-full border px-3.5 py-1.5 font-mono text-mono-xs transition-colors duration-state-change ease-state-change cursor-pointer ${
                            draft.sourceMode === mode.id
                              ? "border-light-primary bg-light-surface-container text-light-primary font-semibold"
                              : "border-light-outline-variant bg-light-background text-light-on-surface-variant hover:border-light-primary"
                          }`}
                        >
                          {mode.label}
                        </button>
                      ))}
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                      <label className="flex flex-col gap-1">
                        <span className="font-label text-label-md text-light-on-surface">
                          Vessel
                        </span>
                        <input
                          className={inputClass}
                          value={draft.vessel}
                          onChange={(e) => setDraft({ ...draft, vessel: e.target.value })}
                        />
                      </label>
                      <label className="flex flex-col gap-1">
                        <span className="font-label text-label-md text-light-on-surface">
                          Destination port
                        </span>
                        <input
                          className={inputClass}
                          value={draft.port}
                          onChange={(e) => setDraft({ ...draft, port: e.target.value })}
                        />
                      </label>
                      <label className="flex flex-col gap-1">
                        <span className="font-label text-label-md text-light-on-surface">
                          Vessel ETA
                        </span>
                        <input
                          type="date"
                          className={inputClass}
                          value={draft.eta}
                          onChange={(e) => setDraft({ ...draft, eta: e.target.value })}
                        />
                      </label>
                      <label className="flex flex-col gap-1">
                        <span className="font-label text-label-md text-light-on-surface">
                          Required delivery
                        </span>
                        <input
                          type="date"
                          className={inputClass}
                          value={draft.delivery}
                          onChange={(e) => setDraft({ ...draft, delivery: e.target.value })}
                        />
                      </label>
                    </div>

                    <div className="rounded-xl border border-light-outline-variant bg-light-surface-container-low p-3.5 flex flex-col gap-2">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-mono text-mono-xs uppercase tracking-wider text-light-primary">
                          Supply manifest (one line per SKU)
                        </span>
                        <button
                          type="button"
                          onClick={syncDraftToPlan}
                          className="font-mono text-mono-xs text-light-primary underline underline-offset-4 hover:opacity-80 cursor-pointer"
                        >
                          Preview quote math
                        </button>
                      </div>
                      <div className="flex items-end gap-3">
                        <textarea
                          rows={3}
                          value={draft.items}
                          onChange={(e) => setDraft({ ...draft, items: e.target.value })}
                          className="w-full resize-none bg-transparent font-body text-body-md text-light-on-surface focus:outline-none"
                          aria-label="Marine supply items"
                        />
                        <button
                          type="submit"
                          aria-label="Submit request to workflow"
                          className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-dark-secondary-container text-dark-on-secondary-container hover:opacity-90 transition-opacity cursor-pointer"
                        >
                          <ArrowUp className="w-4 h-4" aria-hidden="true" />
                        </button>
                      </div>
                    </div>
                  </form>
                )}

                {/* STAGE 2: VERIFY */}
                {stage === 1 && (
                  <div className="flex flex-col gap-3">
                    <div className="overflow-x-auto rounded-lg border border-light-outline-variant">
                      <table className="w-full text-left font-body text-body-sm">
                        <thead className="bg-light-surface-container-low font-mono text-mono-xs uppercase text-light-on-surface-variant border-b border-light-outline-variant">
                          <tr>
                            <th className="py-2.5 px-3">Item</th>
                            <th className="py-2.5 px-3">Qty</th>
                            <th className="py-2.5 px-3">HS Code</th>
                            <th className="py-2.5 px-3">Compliance</th>
                            <th className="py-2.5 px-3">Status</th>
                          </tr>
                        </thead>
                        <tbody>
                          {plan.items.map((item) => {
                            const needsAction =
                              !certConfirmed && item.name.toLowerCase().includes("harness");
                            return (
                              <tr
                                key={item.name}
                                className="border-b last:border-0 border-light-outline-variant"
                              >
                                <td className="py-2.5 px-3 font-medium text-light-on-surface">
                                  {item.name}
                                </td>
                                <td className="py-2.5 px-3 font-mono text-mono-xs tabular-nums whitespace-nowrap">
                                  {item.qty} {item.unit}
                                </td>
                                <td className="py-2.5 px-3 font-mono text-mono-xs tabular-nums">
                                  {item.hsCode}
                                </td>
                                <td className="py-2.5 px-3 text-light-on-surface-variant">
                                  {item.cert}
                                </td>
                                <td className="py-2.5 px-3">
                                  <span
                                    className={`inline-flex rounded-full px-2.5 py-0.5 font-mono text-mono-xs whitespace-nowrap ${
                                      needsAction
                                        ? "bg-light-tertiary-container text-light-on-tertiary-container"
                                        : "bg-success/15 text-success"
                                    }`}
                                  >
                                    {needsAction ? "Confirm EN 361" : "Verified"}
                                  </span>
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}

                {/* STAGE 3: MATCH */}
                {stage === 2 && (
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
                    {plan.quotes.map((supplier, idx) => {
                      const isRec = idx === plan.recommended;
                      return (
                        <div
                          key={supplier.id}
                          className={`rounded-lg border p-4 flex flex-col gap-2.5 ${
                            isRec
                              ? "border-dark-secondary-container bg-light-surface-container-low"
                              : "border-light-outline-variant bg-light-background"
                          }`}
                        >
                          <div className="flex items-start justify-between gap-2">
                            <strong className="font-headline text-headline-sm text-light-on-surface">
                              {supplier.name}
                            </strong>
                            {isRec ? (
                              <span className="rounded-full bg-dark-secondary-container px-2 py-0.5 font-mono text-mono-xs text-dark-on-secondary-container shrink-0">
                                AI Match
                              </span>
                            ) : null}
                          </div>
                          <span className="font-mono text-mono-xs text-light-primary">
                            {supplier.city} · {supplier.lead}d lead · {supplier.rel}% on-time
                          </span>
                          <p className="font-body text-body-sm text-light-on-surface-variant">
                            {supplier.note}
                          </p>
                        </div>
                      );
                    })}
                  </div>
                )}

                {/* STAGE 4: COMPARE */}
                {stage === 3 && (
                  <div className="overflow-x-auto rounded-lg border border-light-outline-variant">
                    <table className="w-full text-left font-body text-body-sm">
                      <thead className="bg-light-surface-container-low font-mono text-mono-xs uppercase text-light-on-surface-variant border-b border-light-outline-variant">
                        <tr>
                          <th className="py-2.5 px-3">Supplier</th>
                          <th className="py-2.5 px-3">Goods</th>
                          <th className="py-2.5 px-3">Freight & Duties</th>
                          <th className="py-2.5 px-3">Landed Total</th>
                          <th className="py-2.5 px-3">Window</th>
                        </tr>
                      </thead>
                      <tbody>
                        {plan.quotes.map((supplier, idx) => {
                          const selected = idx === chosenIndex;
                          const isRec = idx === plan.recommended;
                          return (
                            <tr
                              key={supplier.id}
                              onClick={() => setPick(idx)}
                              className={`border-b last:border-0 border-light-outline-variant cursor-pointer transition-colors ${
                                selected
                                  ? "bg-light-surface-container font-medium"
                                  : "hover:bg-light-surface-container-low"
                              }`}
                            >
                              <td className="py-3 px-3">
                                <div className="flex items-center gap-2">
                                  <span
                                    className={`inline-block h-3.5 w-3.5 rounded-full border ${
                                      selected
                                        ? "border-dark-secondary-container bg-dark-secondary-container"
                                        : "border-light-outline"
                                    }`}
                                    aria-hidden="true"
                                  />
                                  <span>{supplier.name}</span>
                                  {isRec ? (
                                    <span className="rounded-full bg-light-inverse-surface px-2 py-0.5 font-mono text-mono-xs text-light-inverse-on-surface">
                                      Recommended
                                    </span>
                                  ) : null}
                                </div>
                              </td>
                              <td className="py-3 px-3 font-mono text-mono-xs tabular-nums">
                                {money(supplier.goods)}
                              </td>
                              <td className="py-3 px-3 font-mono text-mono-xs tabular-nums">
                                {money(supplier.freight + supplier.duties)}
                              </td>
                              <td className="py-3 px-3 font-mono text-mono-sm font-semibold tabular-nums">
                                {money(supplier.total)}
                              </td>
                              <td className="py-3 px-3">
                                <span
                                  className={`inline-flex rounded-full px-2.5 py-0.5 font-mono text-mono-xs ${
                                    supplier.onTime
                                      ? "bg-success/15 text-success"
                                      : "bg-light-tertiary-container text-light-on-tertiary-container"
                                  }`}
                                >
                                  {supplier.onTime ? "On time" : "Tight cutoff"}
                                </span>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                )}

                {/* STAGE 5: APPROVE */}
                {stage === 4 && (
                  <div className="flex flex-col gap-3">
                    <div className="rounded-lg border border-light-outline-variant bg-light-surface-container-low p-4 flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <span className="font-mono text-mono-xs uppercase text-light-on-surface-variant">
                          Selected vendor
                        </span>
                        <p className="font-headline text-headline-sm text-light-on-surface">
                          {q.name} · {q.city}
                        </p>
                      </div>
                      <div className="text-right">
                        <span className="font-mono text-mono-xs uppercase text-light-on-surface-variant">
                          Locked landed total
                        </span>
                        <p className="font-display text-headline-lg-mobile text-light-on-surface tabular-nums">
                          {money(q.total)}
                        </p>
                      </div>
                    </div>

                    <div className="overflow-x-auto rounded-lg border border-light-outline-variant">
                      <table className="w-full text-left font-body text-body-sm">
                        <thead className="bg-light-surface-container-low font-mono text-mono-xs uppercase text-light-on-surface-variant border-b border-light-outline-variant">
                          <tr>
                            <th className="py-2 px-3">Line item</th>
                            <th className="py-2 px-3">Quantity</th>
                            <th className="py-2 px-3 text-right">Subtotal</th>
                          </tr>
                        </thead>
                        <tbody>
                          {plan.items.map((item) => (
                            <tr key={item.name} className="border-b border-light-outline-variant">
                              <td className="py-2 px-3">{item.name}</td>
                              <td className="py-2 px-3 font-mono text-mono-xs">
                                {item.qty} {item.unit}
                              </td>
                              <td className="py-2 px-3 text-right font-mono text-mono-xs tabular-nums">
                                {money(item.qty * item.price * q.mult)}
                              </td>
                            </tr>
                          ))}
                          <tr className="border-b border-light-outline-variant text-light-on-surface-variant">
                            <td className="py-2 px-3">Freight, port handling & customs duties</td>
                            <td className="py-2 px-3 font-mono text-mono-xs">All-in</td>
                            <td className="py-2 px-3 text-right font-mono text-mono-xs tabular-nums">
                              {money(q.freight + q.duties)}
                            </td>
                          </tr>
                          <tr className="font-semibold bg-light-surface-container-low">
                            <td className="py-2.5 px-3">Consolidated Purchase Order</td>
                            <td className="py-2.5 px-3 font-mono text-mono-xs">{q.lead}d lead</td>
                            <td className="py-2.5 px-3 text-right font-mono text-mono-sm tabular-nums">
                              {money(q.total)}
                            </td>
                          </tr>
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}

                {/* STAGE 6: PAY */}
                {stage === 5 && (
                  <div className="flex flex-col gap-3.5">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <button
                        type="button"
                        onClick={() => setPayMethod("escrow")}
                        className={`rounded-lg border p-4 text-left cursor-pointer transition-colors ${
                          payMethod === "escrow"
                            ? "border-dark-secondary-container bg-light-surface-container-low"
                            : "border-light-outline-variant bg-light-background"
                        }`}
                      >
                        <span className="font-mono text-mono-xs uppercase text-light-primary">
                          Recommended
                        </span>
                        <p className="font-headline text-headline-sm text-light-on-surface mt-1">
                          Reoship Escrow Settlement
                        </p>
                        <p className="font-body text-body-sm text-light-on-surface-variant mt-1">
                          Funds held securely and auto-split to supplier, carrier & customs on proof
                          of inspection.
                        </p>
                      </button>

                      <button
                        type="button"
                        onClick={() => setPayMethod("net15")}
                        className={`rounded-lg border p-4 text-left cursor-pointer transition-colors ${
                          payMethod === "net15"
                            ? "border-dark-secondary-container bg-light-surface-container-low"
                            : "border-light-outline-variant bg-light-background"
                        }`}
                      >
                        <span className="font-mono text-mono-xs uppercase text-light-on-surface-variant">
                          Fleet Account
                        </span>
                        <p className="font-headline text-headline-sm text-light-on-surface mt-1">
                          Net-15 Consolidated Invoice
                        </p>
                        <p className="font-body text-body-sm text-light-on-surface-variant mt-1">
                          Single monthly fleet statement covering goods, duties, and port launch
                          fees.
                        </p>
                      </button>
                    </div>

                    <div className="rounded-lg border border-light-outline-variant bg-light-surface-container-low p-4 grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <div>
                        <span className="font-mono text-mono-xs text-light-on-surface-variant">
                          Supplier goods
                        </span>
                        <p className="font-mono text-mono-sm font-semibold tabular-nums">
                          {money(q.goods)}
                        </p>
                      </div>
                      <div>
                        <span className="font-mono text-mono-xs text-light-on-surface-variant">
                          Freight & duties
                        </span>
                        <p className="font-mono text-mono-sm font-semibold tabular-nums">
                          {money(q.freight + q.duties)}
                        </p>
                      </div>
                      <div>
                        <span className="font-mono text-mono-xs text-light-on-surface-variant">
                          Single settlement
                        </span>
                        <p className="font-mono text-mono-sm font-semibold text-light-primary tabular-nums">
                          {money(q.total)}
                        </p>
                      </div>
                    </div>
                  </div>
                )}

                {/* STAGE 7: INSPECT */}
                {stage === 6 && (
                  <div className="flex flex-col gap-2.5">
                    {INSPECTION_CHECKS.map((check) => {
                      const passed = Boolean(checkedItems[check.id]);
                      return (
                        <button
                          key={check.id}
                          type="button"
                          onClick={() =>
                            setCheckedItems((prev) => ({
                              ...prev,
                              [check.id]: !prev[check.id],
                            }))
                          }
                          className={`rounded-lg border p-3.5 flex items-center justify-between gap-3 text-left cursor-pointer transition-colors ${
                            passed
                              ? "border-success/40 bg-success/5"
                              : "border-light-outline-variant bg-light-background hover:bg-light-surface-container-low"
                          }`}
                        >
                          <span className="inline-flex items-center gap-2.5 font-body text-body-md text-light-on-surface">
                            <CheckCircle2
                              className={`w-4 h-4 shrink-0 ${
                                passed ? "text-success" : "text-light-outline"
                              }`}
                              aria-hidden="true"
                            />
                            {check.label}
                          </span>
                          <span
                            className={`rounded-full px-2.5 py-0.5 font-mono text-mono-xs shrink-0 ${
                              passed
                                ? "bg-success/15 text-success"
                                : "bg-light-surface-container text-light-on-surface-variant"
                            }`}
                          >
                            {passed ? "Passed" : "Click to verify"}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                )}

                {/* STAGE 8: SHIP */}
                {stage === 7 && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div className="rounded-lg border border-light-outline-variant bg-light-surface-container-low p-4 flex flex-col gap-1">
                      <span className="font-mono text-mono-xs uppercase text-light-on-surface-variant">
                        Corridor & Vessel
                      </span>
                      <span className="font-headline text-headline-sm text-light-on-surface">
                        {q.city} → {req.port} ({req.vessel})
                      </span>
                      <span className="font-body text-body-sm text-light-on-surface-variant">
                        {units} units loaded · Tamper-evident seals applied
                      </span>
                    </div>
                    <div className="rounded-lg border border-light-outline-variant bg-light-surface-container-low p-4 flex flex-col gap-1">
                      <span className="font-mono text-mono-xs uppercase text-light-on-surface-variant">
                        Customs & Port Drayage
                      </span>
                      <span className="font-headline text-headline-sm text-success">
                        Pre-cleared · Gate slot locked
                      </span>
                      <span className="font-body text-body-sm text-light-on-surface-variant">
                        e-BL & HS certificates filed automatically
                      </span>
                    </div>
                  </div>
                )}

                {/* STAGE 9: TRACK */}
                {stage === 8 && (
                  <div className="flex flex-col gap-3">
                    <div className="rounded-lg border border-light-outline-variant bg-light-surface-container-low p-4 flex flex-col gap-3">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="font-mono text-mono-xs uppercase text-light-primary">
                          Live route · {req.port} Terminal
                        </span>
                        <span className="font-mono text-mono-xs text-light-on-surface-variant">
                          ETA {req.eta}
                        </span>
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                        {TRACK_MILESTONES.map((m, idx) => {
                          const reached = idx <= trackIndex;
                          return (
                            <div
                              key={m.id}
                              className={`rounded-lg border p-3 flex items-start gap-2.5 ${
                                reached
                                  ? "border-dark-secondary-container bg-light-background"
                                  : "border-light-outline-variant bg-light-background/60 opacity-70"
                              }`}
                            >
                              <CheckCircle2
                                className={`w-4 h-4 mt-0.5 shrink-0 ${
                                  reached ? "text-dark-secondary-container" : "text-light-outline"
                                }`}
                                aria-hidden="true"
                              />
                              <div className="flex flex-col">
                                <span className="font-mono text-mono-xs text-light-on-surface-variant">
                                  {m.time}
                                </span>
                                <span className="font-body text-body-sm font-medium text-light-on-surface">
                                  {m.label}
                                </span>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  </div>
                )}

                {/* STAGE 10: DELIVERED */}
                {stage === 9 && (
                  <div className="rounded-xl border border-success/40 bg-success/5 p-5 flex flex-col gap-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2.5">
                        <CheckCircle2 className="w-6 h-6 text-success" aria-hidden="true" />
                        <div>
                          <h3 className="font-headline text-headline-sm text-light-on-surface">
                            Delivered on time to {req.vessel}
                          </h3>
                          <p className="font-body text-body-sm text-light-on-surface-variant">
                            Signed at {req.port} · Three-way match & inventory reconciled
                          </p>
                        </div>
                      </div>
                      <span className="rounded-full bg-light-inverse-surface px-3 py-1 font-mono text-mono-xs text-light-inverse-on-surface">
                        {money(q.total)} settled
                      </span>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <div className="rounded-lg border border-light-outline-variant bg-light-background p-3">
                        <span className="font-mono text-mono-xs text-light-on-surface-variant">
                          Supplier
                        </span>
                        <p className="font-label text-label-lg text-light-on-surface">{q.name}</p>
                      </div>
                      <div className="rounded-lg border border-light-outline-variant bg-light-background p-3">
                        <span className="font-mono text-mono-xs text-light-on-surface-variant">
                          Lines delivered
                        </span>
                        <p className="font-label text-label-lg text-light-on-surface">
                          {n} of {n} ({units} units)
                        </p>
                      </div>
                      <div className="rounded-lg border border-light-outline-variant bg-light-background p-3">
                        <span className="font-mono text-mono-xs text-light-on-surface-variant">
                          Manual portals chased
                        </span>
                        <p className="font-label text-label-lg text-success">0 chases</p>
                      </div>
                    </div>
                  </div>
                )}

                {/* Stage Footer Navigation Controls */}
                <div className="pt-3 border-t border-light-outline-variant flex flex-wrap items-center justify-between gap-3">
                  <button
                    type="button"
                    disabled={stage === 0}
                    onClick={() => setStage((s) => Math.max(0, s - 1))}
                    className="inline-flex items-center gap-1.5 rounded-full border border-light-outline-variant px-4 py-2 font-label text-label-lg text-light-on-surface disabled:opacity-40 hover:bg-light-surface-container-low cursor-pointer disabled:cursor-not-allowed"
                  >
                    <ArrowLeft className="w-4 h-4" aria-hidden="true" />
                    Previous stage
                  </button>

                  {stage < STAGES.length - 1 ? (
                    <button
                      type="button"
                      onClick={() => advanceStage(stage)}
                      className="inline-flex items-center gap-2 rounded-full bg-dark-secondary-container px-5 py-2.5 font-label text-label-lg text-dark-on-secondary-container hover:opacity-90 transition-opacity cursor-pointer"
                    >
                      <span>{current.suggestions[0]?.label ?? "Continue"}</span>
                      <ArrowRight className="w-4 h-4" aria-hidden="true" />
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={resetPrototype}
                      className="inline-flex items-center gap-2 rounded-full bg-light-inverse-surface px-5 py-2.5 font-label text-label-lg text-light-inverse-on-surface hover:opacity-90 transition-opacity cursor-pointer"
                    >
                      <RotateCcw className="w-4 h-4" aria-hidden="true" />
                      <span>Start another request</span>
                    </button>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* Right Column: AI-Generated Recommendations & Suggested Actions */}
          <aside className="lg:col-span-4 flex flex-col gap-4 lg:sticky lg:top-24">
            <div className="stitch-card rounded-xl bg-light-inverse-surface text-light-inverse-on-surface border border-light-primary p-5 sm:p-6 flex flex-col gap-4">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 font-mono text-mono-xs uppercase tracking-wider text-light-inverse-primary">
                  <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
                  AI Recommendation
                </span>
                <span className="rounded-full bg-light-primary px-2.5 py-0.5 font-mono text-mono-xs text-light-inverse-on-surface">
                  Stage {stage + 1}/10
                </span>
              </div>

              <h3 className="font-display text-headline-sm text-light-inverse-on-surface">
                {current.aiTitle}
              </h3>

              <p className="font-body text-body-md text-dark-on-surface leading-relaxed">
                {current.aiText}
              </p>

              <div className="pt-2 border-t border-light-primary flex flex-col gap-2">
                <span className="font-mono text-mono-xs uppercase tracking-wider text-dark-on-surface-variant">
                  Suggested actions
                </span>
                {current.suggestions.map((action) => (
                  <button
                    key={action.label}
                    type="button"
                    onClick={action.onClick}
                    className={`w-full inline-flex items-center justify-between gap-2 rounded-lg px-3.5 py-2.5 font-label text-label-lg text-left transition-opacity cursor-pointer ${
                      action.primary
                        ? "bg-dark-secondary-container text-dark-on-secondary-container hover:opacity-90"
                        : "border border-light-primary bg-light-primary/35 text-light-inverse-on-surface hover:bg-light-primary/60"
                    }`}
                  >
                    <span>{action.label}</span>
                    <ArrowRight className="w-4 h-4 shrink-0" aria-hidden="true" />
                  </button>
                ))}
              </div>
            </div>

            <div className="rounded-xl border border-light-outline-variant bg-light-background p-4 flex flex-col gap-2">
              <div className="flex items-center justify-between font-mono text-mono-xs text-light-on-surface-variant">
                <span>PROTOTYPE SNAPSHOT</span>
                <span>{maxReached + 1}/10 reached</span>
              </div>
              <div className="flex items-center justify-between text-body-sm">
                <span className="text-light-on-surface-variant">Estimated landed</span>
                <span className="font-mono font-semibold text-light-on-surface tabular-nums">
                  {money(q.total)}
                </span>
              </div>
              <p className="font-body text-body-sm text-light-on-surface-variant">
                UI-only frontend prototype using simulated quotes and milestones. No backend calls
                required.
              </p>
            </div>
          </aside>
        </section>
      </main>

      <SiteFooter />
    </div>
  );
}
