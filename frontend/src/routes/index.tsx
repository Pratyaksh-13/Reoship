import { useState, type FormEvent } from "react";
import {
  ArrowRight,
  BellRing,
  CalendarClock,
  CircleCheck,
  ClipboardCheck,
  CreditCard,
  FileSpreadsheet,
  Lock,
  Mail,
  MessageSquareText,
  PackageCheck,
  PhoneMissed,
  Scale,
  Search,
  Ship,
} from "lucide-react";
import { Link, createFileRoute } from "@tanstack/react-router";

import { HarborIllustration, SiteFooter, SiteHeader } from "@/components/reoship-site";

const steps = [
  { number: "01", title: "Request", copy: "tell us what you need", Icon: FileSpreadsheet },
  { number: "02", title: "Verify", copy: "we check the details", Icon: BellRing },
  { number: "03", title: "Match", copy: "we find suppliers", Icon: Search },
  { number: "04", title: "Compare", copy: "see quotes side by side", Icon: Scale },
  { number: "05", title: "Approve", copy: "confirm your order", Icon: CircleCheck },
  { number: "06", title: "Pay", copy: "clear invoice and terms", Icon: CreditCard },
  { number: "07", title: "Check", copy: "quality and paperwork", Icon: ClipboardCheck },
  { number: "08", title: "Ship", copy: "track it to port or vessel", Icon: Ship },
  { number: "09", title: "Deliver", copy: "confirm and reorder", Icon: PackageCheck },
];

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Reoship | Marine supply, from request to delivery" },
      {
        name: "description",
        content: "One platform for cargo, marine supplies, fish and other shipments.",
      },
      { property: "og:title", content: "Reoship | Marine supply, from request to delivery" },
      {
        property: "og:description",
        content: "One platform for cargo, marine supplies, fish and other shipments.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Index,
});

function Index() {
  const navigate = Route.useNavigate();
  const [email, setEmail] = useState("");
  const [emailError, setEmailError] = useState("");

  function handleEarlyAccess(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const trimmedEmail = email.trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      setEmailError(
        trimmedEmail ? "Enter a valid email address." : "Please enter your email address.",
      );
      return;
    }
    setEmailError("");
    void navigate({ to: "/waitlist", search: { email: trimmedEmail } });
  }

  return (
    <div className="min-h-screen bg-background text-foreground">
      <SiteHeader />
      <main>
        <section className="hero-section">
          <div className="site-container hero-grid">
            <div className="hero-copy">
              <span className="eyebrow">A clearer way to move marine supply</span>
              <h1 className="hero-title" aria-label="Marine supply, from request to delivery.">
                <span aria-hidden="true">Marine supply,</span>
                <span aria-hidden="true">from request</span>
                <span aria-hidden="true">to delivery.</span>
              </h1>
              <p className="hero-description">
                One platform for cargo, marine supplies, fish and other shipments.
              </p>
              <div className="hero-actions">
                <Link to="/waitlist" className="button-primary">
                  Start here <ArrowRight size={18} aria-hidden="true" />
                </Link>
                <Link to="/" hash="how-it-works" className="button-secondary">
                  See how it works
                </Link>
              </div>
              <p className="hero-note">
                <Ship size={17} aria-hidden="true" /> From first request to delivery at port or
                vessel
              </p>
            </div>
            <div className="hero-art-wrap">
              <HarborIllustration />
            </div>
          </div>
        </section>

        <section className="section section-today" aria-labelledby="today-heading">
          <div className="site-container">
            <div className="today-header">
              <span className="eyebrow eyebrow-inverse">How things work today</span>
              <h2 className="section-heading section-heading-inverse" id="today-heading">
                Slow quotes, scattered paperwork, little visibility.
              </h2>
              <p className="section-intro section-intro-inverse">
                Too many threads, files and follow ups between a request and the supplies reaching
                the vessel.
              </p>
            </div>

            <div className="chaos-board" aria-label="Examples of a fragmented supply workflow">
              <div className="chaos-tabs" aria-hidden="true">
                <span>port portal</span>
                <span>supplier portals</span>
                <span>freight quotes</span>
              </div>

              <div className="chaos-card chaos-email-1">
                <div className="chaos-card-head">
                  <Mail size={14} aria-hidden="true" />
                  <strong>Quote request still pending</strong>
                </div>
                <p>Can only do a bigger MOQ. Regards, S.</p>
                <span className="chaos-meta">supplier · tue · long thread</span>
              </div>

              <div className="chaos-card chaos-email-2">
                <div className="chaos-card-head">
                  <Mail size={14} aria-hidden="true" />
                  <strong>Revised pricelist valid till Friday</strong>
                </div>
                <p>New rates attached. The old quote is void.</p>
                <span className="chaos-meta">supplier · attachment · unread</span>
              </div>

              <div className="chaos-card chaos-sheet">
                <span className="chaos-sheet-badge" aria-hidden="true">
                  <FileSpreadsheet size={15} />
                </span>
                <div>
                  <strong>port_suppliers_v2.xlsx</strong>
                  <span className="chaos-meta">edited again last night</span>
                </div>
              </div>

              <div className="chaos-card chaos-portal">
                <div>
                  <div className="chaos-card-head">
                    <Lock size={13} aria-hidden="true" />
                    <strong>Supplier portal password expired</strong>
                  </div>
                  <span className="chaos-meta">reset (again)</span>
                </div>
                <span className="chaos-action-pill">log in</span>
              </div>

              <div className="chaos-card chaos-missed">
                <div className="chaos-card-head">
                  <PhoneMissed size={14} aria-hidden="true" />
                  <strong>Missed call · port agent</strong>
                </div>
                <span className="chaos-meta">second attempt</span>
              </div>

              <div className="chaos-card chaos-calendar">
                <span className="chaos-cal-badge" aria-hidden="true">
                  <CalendarClock size={15} />
                </span>
                <div>
                  <strong>Forwarder call moved again</strong>
                  <span className="chaos-meta">third reschedule this week</span>
                </div>
              </div>

              <div className="chaos-card chaos-chat">
                <span className="chaos-meta">#vessel-ops · this morning</span>
                <p>Any update on the parts? Vessel sails at 18:00</p>
                <span className="chaos-new-pill">new</span>
              </div>

              <div className="chaos-card chaos-dm">
                <span className="chaos-meta">
                  <MessageSquareText size={12} aria-hidden="true" /> ops · direct message
                </span>
                <p>Hey, can you resend the PO? Lost the latest.</p>
              </div>

              <div className="chaos-card chaos-finance">
                <div className="chaos-card-head">
                  <Mail size={14} aria-hidden="true" />
                  <strong>Payment terms approval needed</strong>
                </div>
                <p>Finance needs the PO trail before Thursday.</p>
                <span className="chaos-meta">finance · mon</span>
              </div>

              <div className="chaos-sticky">call the port agent back before 5</div>

              <span className="chaos-pill chaos-pill-1">15+ suppliers messaged</span>
              <span className="chaos-pill chaos-pill-2">4 days of waiting</span>
              <span className="chaos-pill chaos-pill-3">10 replies</span>
              <span className="chaos-pill chaos-pill-4">7 reject on MOQ</span>
              <span className="chaos-pill chaos-pill-5">3 backup orders, hoping one ships</span>
              <span className="chaos-pill chaos-pill-6">6 hands per box</span>
              <span className="chaos-brand-tag">
                <span className="chaos-brand-dot" aria-hidden="true" />
                reoship
              </span>
            </div>
          </div>
        </section>

        <section className="section" id="how-it-works" aria-labelledby="steps-heading">
          <div className="site-container">
            <div className="section-header">
              <div>
                <span className="eyebrow">One clear route</span>
                <h2 className="section-heading" id="steps-heading">
                  How Reoship works
                </h2>
              </div>
              <p className="section-intro">
                A straightforward path from what you need to a confirmed delivery.
              </p>
            </div>
            <div className="steps-grid">
              {steps.map(({ number, title, copy, Icon }) => (
                <article className="step-card" key={number}>
                  <div className="step-topline">
                    <span className="step-icon">
                      <Icon size={20} aria-hidden="true" />
                    </span>
                    <span className="step-number">{number}</span>
                  </div>
                  <h3>{title}</h3>
                  <p>{copy}</p>
                </article>
              ))}
            </div>
          </div>
        </section>

        <section
          className="section section-foam"
          id="early-access"
          aria-labelledby="access-heading"
        >
          <div className="site-container">
            <div className="access-panel">
              <span className="eyebrow">Be part of what’s next</span>
              <h2 className="section-heading" id="access-heading">
                Get early access
              </h2>
              <form className="access-form" noValidate onSubmit={handleEarlyAccess}>
                <div className="access-field">
                  <label className="sr-only" htmlFor="early-access-email">
                    Email address
                  </label>
                  <input
                    className="text-input"
                    id="early-access-email"
                    type="email"
                    value={email}
                    onChange={(event) => {
                      setEmail(event.currentTarget.value);
                      setEmailError("");
                    }}
                    placeholder="Your work email"
                    aria-invalid={Boolean(emailError)}
                    aria-describedby={emailError ? "early-access-error" : undefined}
                  />
                </div>
                <button className="button-primary" type="submit">
                  Join the waitlist <ArrowRight size={18} aria-hidden="true" />
                </button>
              </form>
              {emailError ? (
                <p className="field-error access-error" id="early-access-error" role="alert">
                  {emailError}
                </p>
              ) : null}
            </div>
          </div>
        </section>
      </main>
      <SiteFooter />
    </div>
  );
}
