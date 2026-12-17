import { useEffect, useRef, useState } from "react";
import { Link } from "@tanstack/react-router";
import { api, type WorkflowStage } from "@/lib/api";
import {
  BellRing,
  Check,
  CircleCheck,
  ClipboardCheck,
  CreditCard,
  FileSpreadsheet,
  MapPin,
  PackageCheck,
  RotateCcw,
  Scale,
  Search,
  Ship,
  Sparkles,
} from "lucide-react";

const workflowSteps = [
  {
    number: "01",
    title: "Request",
    copy: "tell us what you need",
    summary: "Submit your requisition list once, with vessel ETA, port, and required items.",
    Icon: FileSpreadsheet,
    badge: "Requisition #RS-4082",
    status: "Submitted",
  },
  {
    number: "02",
    title: "Verify",
    copy: "we check the details",
    summary:
      "Part numbers, quantities, and delivery windows are checked before going to suppliers.",
    Icon: BellRing,
    badge: "Spec Check",
    status: "3/3 verified",
  },
  {
    number: "03",
    title: "Match",
    copy: "we find suppliers",
    summary: "Your request reaches vetted marine suppliers active at the target port.",
    Icon: Search,
    badge: "Port of Singapore",
    status: "4 matched",
  },
  {
    number: "04",
    title: "Compare",
    copy: "see quotes side by side",
    summary: "Review unit pricing, lead times, and stock availability in one clean table.",
    Icon: Scale,
    badge: "Quote Matrix",
    status: "Best value flagged",
  },
  {
    number: "05",
    title: "Approve",
    copy: "confirm your order",
    summary: "Lock in the winning supplier with a clear purchase order and instant sign-off.",
    Icon: CircleCheck,
    badge: "PO #PO-9914",
    status: "Approved",
  },
  {
    number: "06",
    title: "Pay",
    copy: "clear invoice and terms",
    summary: "No buried email trails. Invoice totals, payment terms, and status stay together.",
    Icon: CreditCard,
    badge: "Invoice #INV-217",
    status: "Scheduled",
  },
  {
    number: "07",
    title: "Check",
    copy: "quality and paperwork",
    summary: "Packing lists, certificates, and pre-dispatch inspection stay attached to the order.",
    Icon: ClipboardCheck,
    badge: "Compliance",
    status: "All clear",
  },
  {
    number: "08",
    title: "Ship",
    copy: "track it to port or vessel",
    summary: "Follow every handoff from supplier warehouse to port gate and vessel berth.",
    Icon: Ship,
    badge: "Live Tracking",
    status: "En route",
  },
  {
    number: "09",
    title: "Deliver",
    copy: "confirm and reorder",
    summary: "Confirm receipt onboard with signed proof of delivery and reorder in one click.",
    Icon: PackageCheck,
    badge: "Delivered",
    status: "Signed onboard",
  },
] as const;

const AUTO_ADVANCE_MS = 4200;

function StepVisualPreview({ index }: { index: number }) {
  switch (index) {
    case 0:
      return (
        <div className="wd-preview-body">
          <div className="wd-preview-row">
            <span className="wd-label">Vessel</span>
            <strong>MV Ocean Crest</strong>
          </div>
          <div className="wd-preview-row">
            <span className="wd-label">Port &amp; ETA</span>
            <strong>Singapore · 18:00</strong>
          </div>
          <div className="wd-item-list">
            <div className="wd-item">
              <span>Hydraulic filter kit</span>
              <span className="wd-qty">12 pcs</span>
            </div>
            <div className="wd-item">
              <span>Deck safety harnesses</span>
              <span className="wd-qty">8 pcs</span>
            </div>
            <div className="wd-item">
              <span>Mooring rope coil (220m)</span>
              <span className="wd-qty">2 coils</span>
            </div>
          </div>
        </div>
      );
    case 1:
      return (
        <div className="wd-preview-body">
          <div className="wd-check-list">
            <div className="wd-check-item is-done">
              <span className="wd-check-icon">
                <Check size={13} aria-hidden="true" />
              </span>
              <div>
                <strong>IMPA codes matched</strong>
                <span>All 3 line items standardized</span>
              </div>
            </div>
            <div className="wd-check-item is-done">
              <span className="wd-check-icon">
                <Check size={13} aria-hidden="true" />
              </span>
              <div>
                <strong>Quantities confirmed</strong>
                <span>No duplicate line items found</span>
              </div>
            </div>
            <div className="wd-check-item is-done">
              <span className="wd-check-icon">
                <Check size={13} aria-hidden="true" />
              </span>
              <div>
                <strong>Berth window validated</strong>
                <span>6h buffer before vessel sails</span>
              </div>
            </div>
          </div>
        </div>
      );
    case 2:
      return (
        <div className="wd-preview-body">
          <div className="wd-supplier-list">
            {[
              { name: "HarborLine Marine", dist: "1.4 km", eta: "Replies in 18m" },
              { name: "Pacific Deck Supply", dist: "2.8 km", eta: "Replies in 24m" },
              { name: "Straits Technical", dist: "3.1 km", eta: "Replies in 35m" },
            ].map((s) => (
              <div className="wd-supplier" key={s.name}>
                <div>
                  <strong>{s.name}</strong>
                  <span>{s.eta}</span>
                </div>
                <span className="wd-chip">{s.dist}</span>
              </div>
            ))}
          </div>
        </div>
      );
    case 3:
      return (
        <div className="wd-preview-body">
          <div className="wd-compare-table">
            <div className="wd-compare-head">
              <span>Supplier</span>
              <span>Total</span>
              <span>ETA</span>
            </div>
            <div className="wd-compare-row is-best">
              <span>
                HarborLine <em>Best</em>
              </span>
              <strong>$4,280</strong>
              <span>Same day</span>
            </div>
            <div className="wd-compare-row">
              <span>Pacific Deck</span>
              <strong>$4,610</strong>
              <span>Next day</span>
            </div>
            <div className="wd-compare-row">
              <span>Straits Tech</span>
              <strong>$4,490</strong>
              <span>Same day</span>
            </div>
          </div>
        </div>
      );
    case 4:
      return (
        <div className="wd-preview-body">
          <div className="wd-approval-card">
            <div className="wd-preview-row">
              <span className="wd-label">Selected supplier</span>
              <strong>HarborLine Marine</strong>
            </div>
            <div className="wd-preview-row">
              <span className="wd-label">Order total</span>
              <strong>$4,280.00</strong>
            </div>
            <div className="wd-preview-row">
              <span className="wd-label">Delivery terms</span>
              <strong>Free alongside vessel</strong>
            </div>
            <div className="wd-approved-banner">
              <CircleCheck size={16} aria-hidden="true" />
              Purchase order issued &amp; locked
            </div>
          </div>
        </div>
      );
    case 5:
      return (
        <div className="wd-preview-body">
          <div className="wd-preview-row">
            <span className="wd-label">Invoice total</span>
            <strong>$4,280.00</strong>
          </div>
          <div className="wd-preview-row">
            <span className="wd-label">Terms</span>
            <strong>Net 30 · Verified</strong>
          </div>
          <div className="wd-pay-bar">
            <div className="wd-pay-fill" />
          </div>
          <p className="wd-preview-note">
            Invoice matched automatically against PO #PO-9914 with zero discrepancies.
          </p>
        </div>
      );
    case 6:
      return (
        <div className="wd-preview-body">
          <div className="wd-check-list">
            <div className="wd-check-item is-done">
              <span className="wd-check-icon">
                <Check size={13} aria-hidden="true" />
              </span>
              <div>
                <strong>Packing list &amp; weights</strong>
                <span>Uploaded and verified</span>
              </div>
            </div>
            <div className="wd-check-item is-done">
              <span className="wd-check-icon">
                <Check size={13} aria-hidden="true" />
              </span>
              <div>
                <strong>Certificate of origin</strong>
                <span>Attached to shipment</span>
              </div>
            </div>
            <div className="wd-check-item is-done">
              <span className="wd-check-icon">
                <Check size={13} aria-hidden="true" />
              </span>
              <div>
                <strong>Pre-dispatch photo check</strong>
                <span>Passed · 4 sealed crates</span>
              </div>
            </div>
          </div>
        </div>
      );
    case 7:
      return (
        <div className="wd-preview-body">
          <div className="wd-track-route">
            <div className="wd-track-node is-done">
              <span className="wd-track-dot" />
              <div>
                <strong>Supplier warehouse</strong>
                <span>Dispatched 09:40</span>
              </div>
            </div>
            <div className="wd-track-node is-done">
              <span className="wd-track-dot" />
              <div>
                <strong>Port gate clearance</strong>
                <span>Cleared 11:15</span>
              </div>
            </div>
            <div className="wd-track-node is-active">
              <span className="wd-track-dot" />
              <div>
                <strong>Launch boat to MV Ocean Crest</strong>
                <span>
                  <MapPin size={12} aria-hidden="true" /> Arriving in 25 mins
                </span>
              </div>
            </div>
          </div>
        </div>
      );
    default:
      return (
        <div className="wd-preview-body">
          <div className="wd-delivered-box">
            <span className="wd-delivered-icon">
              <PackageCheck size={24} aria-hidden="true" />
            </span>
            <strong>Received onboard · 12:40</strong>
            <p>Signed by Chief Officer. All 4 crates checked and logged in order history.</p>
            <span className="wd-reorder-pill">
              <RotateCcw size={13} aria-hidden="true" /> Reorder in one click
            </span>
          </div>
        </div>
      );
  }
}

export function WorkflowDemo() {
  const trackRef = useRef<HTMLDivElement>(null);
  const mountedRef = useRef(false);
  const [activeIndex, setActiveIndex] = useState(0);
  const [liveSummary, setLiveSummary] = useState<{
    reference_code: string;
    vessel_name: string;
    destination_port: string;
    stage: WorkflowStage;
    status_detail: string;
  } | null>(null);

  useEffect(() => {
    api
      .getLatestSummary()
      .then(({ latest }) => {
        if (latest) setLiveSummary(latest);
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (!mountedRef.current) {
      mountedRef.current = true;
      return;
    }
    window.dispatchEvent(
      new CustomEvent("reoship:stage-wave", { detail: { stageIndex: activeIndex } }),
    );
  }, [activeIndex]);

  useEffect(() => {
    let rafId = 0;

    function updateFromScroll() {
      rafId = 0;
      const track = trackRef.current;
      if (!track) return;
      const rect = track.getBoundingClientRect();
      const scrollable = track.offsetHeight - window.innerHeight;
      if (scrollable <= 0) return;

      const progress = Math.min(Math.max(-rect.top / scrollable, 0), 0.9999);
      const nextIndex = Math.floor(progress * workflowSteps.length);
      setActiveIndex((prev) => (prev === nextIndex ? prev : nextIndex));
    }

    function onScroll() {
      if (!rafId) {
        rafId = window.requestAnimationFrame(updateFromScroll);
      }
    }

    updateFromScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, []);

  const activeStep = workflowSteps[activeIndex] ?? workflowSteps[0];
  const ActiveIcon = activeStep.Icon;
  const progressPercent = ((activeIndex + 1) / workflowSteps.length) * 100;
  const routePercent = (activeIndex / (workflowSteps.length - 1)) * 100;

  function selectStep(index: number) {
    setActiveIndex(index);
    const track = trackRef.current;
    if (!track) return;
    const scrollable = track.offsetHeight - window.innerHeight;
    if (scrollable <= 0) return;
    const trackTop = window.scrollY + track.getBoundingClientRect().top;
    const targetY = trackTop + ((index + 0.15) / workflowSteps.length) * scrollable;
    window.scrollTo({ top: targetY, behavior: "smooth" });
  }

  return (
    <div className="wd-scroll-track" ref={trackRef}>
      <div className="wd-sticky-frame">
        <div className="wd-shell">
          <div className="wd-rail" role="tablist" aria-label="Reoship workflow steps">
            {workflowSteps.map((step, index) => {
              const Icon = step.Icon;
              const isActive = index === activeIndex;
              const isDone = index < activeIndex;
              return (
                <button
                  key={step.number}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  aria-controls="wd-stage-panel"
                  id={`wd-tab-${step.number}`}
                  className={`wd-step-btn${isActive ? " is-active" : ""}${isDone ? " is-done" : ""}`}
                  onClick={() => selectStep(index)}
                >
                  <span className="wd-step-btn-top">
                    <span className="wd-step-btn-icon">
                      {isDone ? (
                        <Check size={15} aria-hidden="true" />
                      ) : (
                        <Icon size={15} aria-hidden="true" />
                      )}
                    </span>
                    <span className="wd-step-btn-num">{step.number}</span>
                  </span>
                  <strong>{step.title}</strong>
                  <span className="wd-step-btn-copy">{step.copy}</span>
                </button>
              );
            })}
          </div>

          <div
            className="wd-stage"
            id="wd-stage-panel"
            role="tabpanel"
            aria-labelledby={`wd-tab-${activeStep.number}`}
          >
            <div className="wd-stage-progress" aria-hidden="true">
              <div className="wd-stage-progress-fill" style={{ width: `${progressPercent}%` }} />
            </div>

            <div className="wd-stage-grid" key={activeStep.number}>
              <div className="wd-stage-copy">
                <span className="wd-stage-eyebrow">
                  <Sparkles size={13} aria-hidden="true" />
                  Step {activeStep.number} of 09
                </span>
                <h3 className="wd-stage-title">
                  <span className="wd-stage-icon">
                    <ActiveIcon size={20} aria-hidden="true" />
                  </span>
                  {activeStep.title}
                </h3>
                <p className="wd-stage-summary">{activeStep.summary}</p>
              </div>

              <div className="wd-preview">
                <div className="wd-preview-head">
                  <span className="wd-preview-badge">
                    {liveSummary
                      ? `${liveSummary.reference_code} · Live ${liveSummary.stage}`
                      : activeStep.badge}
                  </span>
                  <Link to="/request" className="wd-preview-status">
                    {liveSummary ? "Open Request Desk" : activeStep.status}
                  </Link>
                </div>
                <StepVisualPreview index={activeIndex} />
              </div>
            </div>
          </div>

          <div className="wd-journey" aria-hidden="true">
            <div className="wd-journey-track">
              <svg
                className="wd-journey-svg"
                viewBox="0 0 900 64"
                preserveAspectRatio="none"
                fill="none"
              >
                <defs>
                  <linearGradient
                    id="wd-route-grad"
                    x1="0"
                    y1="0"
                    x2="900"
                    y2="0"
                    gradientUnits="userSpaceOnUse"
                  >
                    <stop offset="0%" stopColor="var(--ocean)" />
                    <stop offset="100%" stopColor="var(--aqua)" />
                  </linearGradient>
                </defs>
                <path
                  d="M 18 40 Q 112 22 225 36 T 450 32 T 675 36 T 882 30"
                  stroke="color-mix(in oklab, var(--aqua) 22%, transparent)"
                  strokeWidth="1.5"
                  strokeLinecap="round"
                />
                <path
                  d="M 18 48 Q 140 56 270 44 T 540 46 T 882 42"
                  stroke="color-mix(in oklab, var(--ocean) 14%, transparent)"
                  strokeWidth="1.25"
                  strokeLinecap="round"
                />
                <path
                  d="M 24 32 C 160 16, 290 46, 450 32 C 610 18, 740 44, 876 32"
                  stroke="color-mix(in oklab, var(--navy) 12%, transparent)"
                  strokeWidth="3"
                  strokeDasharray="6 6"
                  strokeLinecap="round"
                />
                <path
                  d="M 24 32 C 160 16, 290 46, 450 32 C 610 18, 740 44, 876 32"
                  stroke="url(#wd-route-grad)"
                  strokeWidth="3.5"
                  strokeLinecap="round"
                  pathLength={100}
                  strokeDasharray="100"
                  strokeDashoffset={100 - routePercent}
                  style={{ transition: "stroke-dashoffset 420ms cubic-bezier(0.22, 1, 0.36, 1)" }}
                />
              </svg>
              <div className="wd-journey-nodes">
                {workflowSteps.map((step, index) => (
                  <span
                    key={step.number}
                    className={`wd-journey-node${index <= activeIndex ? " is-reached" : ""}${index === activeIndex ? " is-current" : ""}`}
                  />
                ))}
              </div>
              <div className="wd-journey-vessel" style={{ left: `${routePercent}%` }}>
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                  <path d="M4 15.5L6.2 19h11.6L20 15.5H4Z" fill="currentColor" />
                  <path
                    d="M7 15.5V11h6.5l2.5 4.5M10 11V7.5h3V11"
                    stroke="currentColor"
                    strokeWidth="1.7"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              </div>
            </div>
            <div className="wd-journey-labels">
              <span>01 Request</span>
              <span>
                {activeStep.number} · {activeStep.title}
              </span>
              <span>09 Deliver</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
