import { useEffect, useState } from "react";
import {
  BellRing,
  Check,
  ChevronLeft,
  ChevronRight,
  CircleCheck,
  ClipboardCheck,
  CreditCard,
  FileSpreadsheet,
  MapPin,
  PackageCheck,
  Pause,
  Play,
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
    summary: "Part numbers, quantities, and delivery windows are checked before going to suppliers.",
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
  const [activeIndex, setActiveIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(true);

  useEffect(() => {
    if (!isPlaying) return;
    const timer = window.setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % workflowSteps.length);
    }, AUTO_ADVANCE_MS);
    return () => window.clearInterval(timer);
  }, [isPlaying]);

  const activeStep = workflowSteps[activeIndex] ?? workflowSteps[0];
  const ActiveIcon = activeStep.Icon;
  const progressPercent = ((activeIndex + 1) / workflowSteps.length) * 100;

  function selectStep(index: number) {
    setActiveIndex(index);
    setIsPlaying(false);
  }

  function handlePrev() {
    setActiveIndex((prev) => (prev - 1 + workflowSteps.length) % workflowSteps.length);
    setIsPlaying(false);
  }

  function handleNext() {
    setActiveIndex((prev) => (prev + 1) % workflowSteps.length);
    setIsPlaying(false);
  }

  return (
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

            <div className="wd-controls">
              <button
                type="button"
                className="wd-ctrl-btn"
                onClick={handlePrev}
                aria-label="Previous step"
              >
                <ChevronLeft size={17} aria-hidden="true" />
                Prev
              </button>
              <button
                type="button"
                className="wd-ctrl-btn wd-ctrl-play"
                onClick={() => setIsPlaying((playing) => !playing)}
                aria-label={isPlaying ? "Pause walkthrough" : "Play walkthrough"}
              >
                {isPlaying ? (
                  <>
                    <Pause size={15} aria-hidden="true" /> Pause
                  </>
                ) : (
                  <>
                    <Play size={15} aria-hidden="true" /> Play tour
                  </>
                )}
              </button>
              <button
                type="button"
                className="wd-ctrl-btn"
                onClick={handleNext}
                aria-label="Next step"
              >
                Next
                <ChevronRight size={17} aria-hidden="true" />
              </button>
            </div>
          </div>

          <div className="wd-preview">
            <div className="wd-preview-head">
              <span className="wd-preview-badge">{activeStep.badge}</span>
              <span className="wd-preview-status">{activeStep.status}</span>
            </div>
            <StepVisualPreview index={activeIndex} />
          </div>
        </div>
      </div>
    </div>
  );
}
