import { useState } from "react";
import { ArrowRight, Menu, X } from "lucide-react";
import { Link } from "@tanstack/react-router";

export function ReoshipLogo({ inverse = false }: { inverse?: boolean }) {
  return (
    <Link
      to="/"
      className={`brand-logo${inverse ? " brand-logo-inverse" : ""}`}
      aria-label="Reoship home"
    >
      <svg width="36" height="36" viewBox="0 0 36 36" fill="none" aria-hidden="true">
        <circle cx="18" cy="6.5" r="3" stroke="currentColor" strokeWidth="2.2" />
        <path
          d="M18 9.5V25M11.5 15.5h13M10 22.5c1.1 4.1 4.1 6.6 8 6.6s6.9-2.5 8-6.6M10 22.5l-3.5 3.7M26 22.5l3.5 3.7"
          stroke="currentColor"
          strokeWidth="2.2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          className="logo-wave"
          d="M4 31.7c2.2-1.6 4.4-1.6 6.6 0s4.4 1.6 6.6 0 4.4-1.6 6.6 0 4.4 1.6 6.6 0 4.4-1.6 6.6 0"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
        />
      </svg>
      <span className="brand-word">Reoship</span>
    </Link>
  );
}

export function SiteHeader() {
  const [menuOpen, setMenuOpen] = useState(false);

  function closeMenu() {
    setMenuOpen(false);
  }

  return (
    <header className="site-header">
      <div className="site-container header-inner">
        <ReoshipLogo />
        <nav className="desktop-nav" aria-label="Main navigation">
          <div className="desktop-nav-links">
            <Link to="/request" className="nav-link">
              Request Desk
            </Link>
          </div>
          <Link to="/waitlist" className="button-primary">
            Join the waitlist <ArrowRight size={17} aria-hidden="true" />
          </Link>
        </nav>
        <button
          className="menu-toggle"
          type="button"
          aria-label={menuOpen ? "Close menu" : "Open menu"}
          aria-expanded={menuOpen}
          aria-controls="mobile-navigation"
          onClick={() => setMenuOpen((open) => !open)}
        >
          {menuOpen ? <X size={21} aria-hidden="true" /> : <Menu size={21} aria-hidden="true" />}
        </button>
      </div>
      <nav
        className="mobile-nav"
        id="mobile-navigation"
        data-open={menuOpen}
        aria-label="Mobile navigation"
      >
        <Link to="/request" className="nav-link" onClick={closeMenu}>
          Request Desk
        </Link>
        <Link to="/waitlist" className="button-primary" onClick={closeMenu}>
          Join the waitlist <ArrowRight size={17} aria-hidden="true" />
        </Link>
      </nav>
    </header>
  );
}

export function SiteFooter() {
  return (
    <footer className="site-footer" id="contact">
      <div className="site-container">
        <div className="footer-grid">
          <div className="footer-brand">
            <ReoshipLogo inverse />
            <p className="footer-copy">Marine supply, from request to delivery.</p>
            <p className="footer-note">
              One platform for cargo, marine supplies, fish and other shipments.
            </p>
          </div>
          <nav className="footer-column" aria-label="Platform links">
            <h3 className="footer-heading">Platform</h3>
            <Link to="/request">Request Desk</Link>
            <Link to="/" hash="how-it-works">
              How Reoship works
            </Link>
            <Link to="/" hash="early-access">
              Early access
            </Link>
            <Link to="/waitlist">Join the waitlist</Link>
          </nav>
          <nav className="footer-column" aria-label="Connect links">
            <h3 className="footer-heading">Get in touch</h3>
            <a href="mailto:hello@reoship.com">hello@reoship.com</a>
            <a href="https://www.linkedin.com" target="_blank" rel="noreferrer">
              LinkedIn
            </a>
            <a href="mailto:hello@reoship.com" className="footer-cta-link">
              <span>Connect</span>
              <ArrowRight size={14} aria-hidden="true" />
            </a>
          </nav>
        </div>
        <div className="footer-bottom">
          <p>© {new Date().getFullYear()} Reoship. All rights reserved.</p>
          <p>From first request to confirmed vessel delivery.</p>
        </div>
      </div>
    </footer>
  );
}

export function HarborIllustration() {
  return (
    <svg
      className="harbor-art"
      viewBox="0 0 640 520"
      role="img"
      aria-labelledby="harbor-title harbor-description"
      xmlns="http://www.w3.org/2000/svg"
    >
      <title id="harbor-title">A cargo vessel alongside a port</title>
      <desc id="harbor-description">
        A flat illustration of a container ship, dock cranes, stacked cargo, and layered ocean
        waves.
      </desc>
      <defs>
        <linearGradient
          id="sea-gradient"
          x1="320"
          y1="328"
          x2="320"
          y2="498"
          gradientUnits="userSpaceOnUse"
        >
          <stop stopColor="var(--aqua)" stopOpacity=".23" />
          <stop offset="1" stopColor="var(--aqua)" stopOpacity=".58" />
        </linearGradient>
        <linearGradient
          id="hull-gradient"
          x1="150"
          y1="350"
          x2="524"
          y2="430"
          gradientUnits="userSpaceOnUse"
        >
          <stop stopColor="var(--navy)" />
          <stop offset="1" stopColor="var(--ocean)" />
        </linearGradient>
      </defs>
      <rect x="12" y="12" width="616" height="496" rx="34" fill="var(--foam)" />
      <circle cx="522" cy="100" r="40" fill="var(--aqua)" fillOpacity=".23" />
      <circle cx="522" cy="100" r="25" fill="var(--aqua)" fillOpacity=".26" />
      <path
        d="M33 268c51-39 97-45 153-19 52 24 95 26 145 0 49-25 98-23 142 6 52 34 92 37 134 11v102H33V268Z"
        fill="#D5EDF4"
      />
      <path d="M45 291h88v66H45z" fill="var(--ocean)" fillOpacity=".8" />
      <path
        d="M52 302h74M52 316h74M52 330h74M52 344h74"
        stroke="var(--foam)"
        strokeOpacity=".65"
        strokeWidth="3"
      />
      <path d="M155 253V116h13v137M111 148h123v12H111z" fill="var(--navy)" />
      <path
        d="m155 116 118 26v11H155zM164 151h12v70h-12zM274 142v114h-12V145"
        fill="var(--ocean)"
      />
      <path d="m261 256 23-8v8l-23 11z" fill="var(--navy)" />
      <path d="M488 262V93h12v169M446 112h105v11H446z" fill="var(--navy)" />
      <path d="m495 94 78 22v10h-78zM489 120h11v91h-11zM573 116v146h-11V120" fill="var(--aqua)" />
      <path d="m562 261 23-8v8l-23 11z" fill="var(--navy)" />
      <path d="M194 302v-55h71v55z" fill="#74C4D5" />
      <path
        d="M201 255h57M201 269h57M201 283h57"
        stroke="var(--foam)"
        strokeOpacity=".78"
        strokeWidth="4"
      />
      <path d="M271 302v-72h69v72z" fill="var(--ocean)" />
      <path
        d="M279 239h53M279 254h53M279 269h53M279 284h53"
        stroke="var(--foam)"
        strokeOpacity=".65"
        strokeWidth="4"
      />
      <path d="M346 302v-55h70v55z" fill="#67B6C8" />
      <path
        d="M354 255h54M354 269h54M354 283h54"
        stroke="var(--foam)"
        strokeOpacity=".78"
        strokeWidth="4"
      />
      <path d="M419 302v-69h58v69z" fill="var(--navy)" />
      <path
        d="M426 241h44M426 256h44M426 271h44M426 286h44"
        stroke="var(--foam)"
        strokeOpacity=".52"
        strokeWidth="4"
      />
      <path
        d="M155 301h378l-34 75c-8 17-26 28-45 28H226c-17 0-33-10-41-25l-30-78Z"
        fill="url(#hull-gradient)"
      />
      <path d="M172 322h352" stroke="var(--aqua)" strokeWidth="5" />
      <path
        d="M194 378c52 9 101 13 154 13 57 0 104-5 137-15"
        stroke="var(--foam)"
        strokeOpacity=".45"
        strokeWidth="3"
      />
      <path d="M202 402v18M490 394v26" stroke="var(--navy)" strokeWidth="6" strokeLinecap="round" />
      <path
        d="M33 424c28-12 57-12 85 0s57 12 85 0 57-12 85 0 57 12 85 0 57-12 85 0 57 12 85 0 57-12 85 0"
        stroke="var(--ocean)"
        strokeOpacity=".58"
        strokeWidth="5"
        strokeLinecap="round"
      />
      <path
        d="M33 453c28-12 57-12 85 0s57 12 85 0 57-12 85 0 57 12 85 0 57-12 85 0 57 12 85 0 57-12 85 0"
        stroke="var(--aqua)"
        strokeOpacity=".77"
        strokeWidth="5"
        strokeLinecap="round"
      />
      <path
        d="M220 449h198"
        stroke="var(--navy)"
        strokeOpacity=".11"
        strokeWidth="2"
        strokeDasharray="5 9"
      />
      <path
        d="M106 204h29M109 216h49M403 190h31M392 202h52"
        stroke="var(--aqua)"
        strokeWidth="4"
        strokeLinecap="round"
      />
    </svg>
  );
}
