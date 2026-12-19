import { Link, useRouterState } from "@tanstack/react-router";

function AnchorMark({ waveClass }: { waveClass: string }) {
  return (
    <svg
      viewBox="0 0 32 32"
      className="w-7 h-7 sm:w-9 sm:h-9 text-light-primary shrink-0"
      fill="none"
      aria-hidden="true"
    >
      <circle
        cx="16"
        cy="7"
        r="2.75"
        stroke="currentColor"
        strokeWidth="2.4"
        strokeLinecap="round"
      />
      <path
        d="M16 10V22M11.5 13.5H20.5"
        stroke="currentColor"
        strokeWidth="2.4"
        strokeLinecap="round"
      />
      <path
        d="M8.5 19.5L10.5 17.5C11.7 20.3 13.6 21.8 16 21.8C18.4 21.8 20.3 20.3 21.5 17.5L23.5 19.5"
        stroke="currentColor"
        strokeWidth="2.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M5.5 26C7.8 24.4 10 24.4 12.2 26C14.4 27.6 16.6 27.6 18.8 26C21 24.4 23.2 24.4 26.5 26"
        className={waveClass}
        stroke="currentColor"
        strokeWidth="2.4"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function SiteHeader() {
  const pathname = useRouterState({ select: (state) => state.location.pathname });
  const isThesis = pathname === "/thesis";
  const isPortal = pathname === "/login" || pathname === "/workspace" || pathname === "/request";
  const isWaitlist = pathname === "/waitlist";

  return (
    <header className="sticky top-0 z-40 bg-light-background/95 backdrop-blur-md border-b border-light-outline-variant">
      <div className="max-w-7xl mx-auto px-3 sm:px-page-margin h-16 sm:h-20 flex items-center justify-between gap-2 sm:gap-gutter-md">
        <Link
          to="/"
          className="inline-flex items-center gap-1.5 sm:gap-gutter-sm text-light-primary shrink-0 transition-opacity duration-state-change ease-state-change hover:opacity-85"
        >
          <AnchorMark waveClass="text-dark-secondary-container" />
          <span
            className="font-headline text-[20px] leading-[26px] sm:text-headline-md tracking-tight text-light-primary"
            data-design-text-token="headline-md"
          >
            Reoship
          </span>
        </Link>

        <nav className="flex items-center gap-2.5 sm:gap-gutter-xl min-w-0" aria-label="Primary">
          <Link
            to="/thesis"
            aria-current={isThesis ? "page" : undefined}
            className={`inline-block font-mono text-[11px] sm:text-mono-sm uppercase tracking-wider transition-colors duration-state-change ease-state-change whitespace-nowrap ${
              isThesis
                ? "text-light-secondary font-semibold"
                : "text-light-primary hover:text-light-secondary"
            }`}
            data-design-text-token="mono-sm"
          >
            Thesis
          </Link>
          <Link
            to="/login"
            aria-current={isPortal ? "page" : undefined}
            className={`inline-block font-mono text-[11px] sm:text-mono-sm uppercase tracking-wider transition-colors duration-state-change ease-state-change whitespace-nowrap ${
              isPortal
                ? "text-light-secondary font-semibold"
                : "text-light-primary hover:text-light-secondary"
            }`}
            data-design-text-token="mono-sm"
          >
            {pathname === "/workspace" ? "Demo" : pathname === "/request" ? "Workspace" : "Login"}
          </Link>
          <Link
            to="/waitlist"
            aria-current={isWaitlist ? "page" : undefined}
            data-component-id="button-with-icon"
            data-component-type="button"
            data-component-variant="with-icon"
            className="group inline-flex items-center justify-center gap-1.5 sm:gap-gutter-sm px-3 sm:px-gutter-lg py-1.5 sm:py-gutter-sm rounded-full bg-dark-secondary-container text-dark-on-secondary-container hover:opacity-90 transition-all duration-state-change ease-state-change shrink-0 whitespace-nowrap"
          >
            <span
              className="font-label text-[13px] leading-[18px] sm:text-label-lg"
              data-design-text-token="label-lg"
            >
              <span className="sm:hidden">Waitlist</span>
              <span className="hidden sm:inline">Join the waitlist</span>
            </span>
            <span
              className="material-symbols-outlined hidden sm:inline-block text-body-md sm:text-body-lg transition-transform duration-state-change ease-state-change group-hover:translate-x-0.5"
              aria-hidden="true"
            >
              arrow_forward
            </span>
          </Link>
        </nav>
      </div>
    </header>
  );
}

export function SiteFooter() {
  return (
    <footer className="relative z-10 border-t border-light-outline-variant bg-light-surface-container-low py-12 sm:py-16">
      <div className="max-w-7xl mx-auto px-page-margin flex flex-col gap-gutter-xl">
        <div className="flex flex-col md:flex-row items-start justify-between gap-gutter-xl">
          <div className="flex flex-col gap-gutter-sm">
            <Link
              to="/"
              className="inline-flex items-center gap-gutter-sm text-light-on-surface self-start"
            >
              <svg
                viewBox="0 0 32 32"
                className="w-7 h-7 text-light-primary shrink-0"
                fill="none"
                aria-hidden="true"
              >
                <circle
                  cx="16"
                  cy="7"
                  r="2.75"
                  stroke="currentColor"
                  strokeWidth="2.4"
                  strokeLinecap="round"
                />
                <path
                  d="M16 10V22M11.5 13.5H20.5"
                  stroke="currentColor"
                  strokeWidth="2.4"
                  strokeLinecap="round"
                />
                <path
                  d="M8.5 19.5L10.5 17.5C11.7 20.3 13.6 21.8 16 21.8C18.4 21.8 20.3 20.3 21.5 17.5L23.5 19.5"
                  stroke="currentColor"
                  strokeWidth="2.4"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                <path
                  d="M5.5 26C7.8 24.4 10 24.4 12.2 26C14.4 27.6 16.6 27.6 18.8 26C21 24.4 23.2 24.4 26.5 26"
                  className="text-dark-primary-container"
                  stroke="currentColor"
                  strokeWidth="2.4"
                  strokeLinecap="round"
                />
              </svg>
              <span className="font-headline text-headline-sm" data-design-text-token="headline-sm">
                Reoship
              </span>
            </Link>
            <p
              className="font-body text-body-md text-light-on-surface-variant max-w-sm sm:text-justify"
              data-design-text-token="body-md"
            >
              Marine logistics, from request to delivery. One operating layer for cargo, marine
              supplies, chilled fish, and port shipments.
            </p>
          </div>
          <div className="flex flex-wrap sm:flex-nowrap items-start gap-gutter-xl md:gap-20">
            <div className="flex flex-col gap-gutter-sm">
              <span
                className="font-mono text-mono-xs uppercase tracking-wider text-light-on-surface-variant"
                data-design-text-token="mono-xs"
              >
                Platform
              </span>
              <Link
                to="/login"
                className="font-body text-body-sm text-light-on-surface hover:text-light-primary transition-colors duration-state-change ease-state-change whitespace-nowrap"
                data-design-text-token="body-sm"
              >
                Login
              </Link>
              <Link
                to="/thesis"
                className="font-body text-body-sm text-light-on-surface hover:text-light-primary transition-colors duration-state-change ease-state-change whitespace-nowrap"
                data-design-text-token="body-sm"
              >
                Our thesis
              </Link>
              <Link
                to="/workspace"
                className="font-body text-body-sm text-light-on-surface hover:text-light-primary transition-colors duration-state-change ease-state-change whitespace-nowrap"
                data-design-text-token="body-sm"
              >
                Interactive demo
              </Link>
              <Link
                to="/waitlist"
                className="font-body text-body-sm text-light-on-surface hover:text-light-primary transition-colors duration-state-change ease-state-change whitespace-nowrap"
                data-design-text-token="body-sm"
              >
                Join the waitlist
              </Link>
            </div>

            <div className="flex flex-col gap-gutter-sm">
              <span
                className="font-mono text-mono-xs uppercase tracking-wider text-light-on-surface-variant"
                data-design-text-token="mono-xs"
              >
                Get in touch
              </span>
              <a
                href="mailto:contact@reoship.com"
                className="font-body text-body-sm text-light-on-surface hover:text-light-primary transition-colors duration-state-change ease-state-change whitespace-nowrap"
                data-design-text-token="body-sm"
              >
                contact@reoship.com
              </a>
              <a
                href="https://www.linkedin.com"
                target="_blank"
                rel="noreferrer"
                className="font-body text-body-sm text-light-on-surface hover:text-light-primary transition-colors duration-state-change ease-state-change whitespace-nowrap"
                data-design-text-token="body-sm"
              >
                LinkedIn
              </a>
            </div>
          </div>
        </div>

        <div className="pt-gutter-lg border-t border-light-outline-variant flex flex-col sm:flex-row items-start sm:items-center justify-between gap-gutter-sm text-light-on-surface-variant">
          <span className="font-mono text-mono-xs" data-design-text-token="mono-xs">
            © 2026 Reoship. All rights reserved.
          </span>
          <span className="font-mono text-mono-xs" data-design-text-token="mono-xs">
            From first request to confirmed marine delivery.
          </span>
        </div>
      </div>
    </footer>
  );
}
