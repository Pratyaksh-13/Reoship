import { useState, type FormEvent } from "react";
import { Link, createFileRoute, useNavigate } from "@tanstack/react-router";
import { ArrowRight, Lock, Ship, Sparkles } from "lucide-react";

import { SiteFooter, SiteHeader } from "@/components/reoship-site";

export const Route = createFileRoute("/login")({
  head: () => ({
    meta: [
      { title: "Login | Reoship" },
      {
        name: "description",
        content: "Sign in to explore the Reoship 10-stage marine procurement workspace.",
      },
    ],
  }),
  component: LoginPage,
});

const DEMO_ACCOUNTS = [
  { label: "Buyer · MV Ocean Crest", email: "buyer@reoship.com" },
  { label: "Fleet Ops · Rotterdam", email: "fleet@meridian-shipping.com" },
];

function LoginPage() {
  const navigate = useNavigate();
  const [email, setEmail] = useState("buyer@reoship.com");
  const [password, setPassword] = useState("demo-access");
  const [error, setError] = useState("");

  function signInAs(targetEmail: string) {
    const clean = targetEmail.trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(clean)) {
      setError("Please enter a valid work email address.");
      return;
    }
    setError("");
    try {
      window.sessionStorage.setItem("reoship-sample-user", clean);
    } catch {
      // Ignore storage blocks in restricted browsers
    }
    void navigate({ to: "/workspace" });
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    signInAs(email);
  }

  return (
    <div className="min-h-screen flex flex-col stitch-scope bg-light-inverse-surface text-light-inverse-on-surface">
      <SiteHeader />

      <main className="relative flex-1 flex items-center justify-center px-page-margin py-14 sm:py-20 overflow-hidden">
        <div className="access-glow absolute inset-0 pointer-events-none" aria-hidden="true" />

        <div className="relative z-10 w-full max-w-4xl grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
          <div className="lg:col-span-6 flex flex-col gap-gutter-md">
            <span className="inline-flex items-center gap-2 font-mono text-mono-xs uppercase tracking-wider text-light-inverse-primary">
              <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
              Buyer Portal · Interactive Prototype
            </span>
            <h1 className="font-display text-display-md-mobile md:text-display-md text-light-inverse-on-surface text-balance">
              One desk from request to vessel delivery.
            </h1>
            <p className="font-body text-body-lg text-dark-on-surface-variant">
              Sign in to walk through all 10 automated stages—with AI recommendations, landed
              comparisons, escrow settlement, pre-shipment inspection, and live tracking.
            </p>
            <div className="flex flex-wrap items-center gap-2 pt-1">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-light-primary bg-light-primary/40 px-3 py-1 font-mono text-mono-xs text-light-inverse-on-surface">
                <Ship className="w-3.5 h-3.5 text-light-inverse-primary" aria-hidden="true" />
                10-stage procurement flow
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-light-primary bg-light-primary/40 px-3 py-1 font-mono text-mono-xs text-light-inverse-on-surface">
                Frontend prototype · Instant access
              </span>
            </div>
          </div>

          <div className="lg:col-span-6">
            <div className="stitch-card rounded-xl bg-light-background text-light-on-surface border border-light-outline-variant p-6 sm:p-8 flex flex-col gap-6 shadow-xl">
              <div className="flex flex-col gap-1">
                <span className="font-mono text-mono-xs uppercase tracking-wider text-light-primary">
                  Sign in to workspace
                </span>
                <h2 className="font-display text-headline-md text-light-on-surface">
                  Welcome back
                </h2>
              </div>

              <div className="flex flex-col gap-2">
                <span className="font-mono text-mono-xs uppercase tracking-wider text-light-on-surface-variant">
                  Quick demo sign-in
                </span>
                <div className="flex flex-wrap gap-2">
                  {DEMO_ACCOUNTS.map((account) => (
                    <button
                      key={account.email}
                      type="button"
                      onClick={() => signInAs(account.email)}
                      className="inline-flex items-center gap-1.5 rounded-full border border-light-outline-variant bg-light-surface-container-low px-3.5 py-1.5 font-mono text-mono-xs text-light-primary hover:bg-light-surface-container transition-colors duration-state-change ease-state-change cursor-pointer"
                    >
                      <Lock className="w-3 h-3" aria-hidden="true" />
                      {account.label}
                    </button>
                  ))}
                </div>
              </div>

              <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-4">
                <label className="flex flex-col gap-1.5">
                  <span className="font-label text-label-lg text-light-on-surface">Work email</span>
                  <input
                    type="email"
                    autoComplete="email"
                    required
                    value={email}
                    onChange={(e) => {
                      setEmail(e.target.value);
                      if (error) setError("");
                    }}
                    className="w-full rounded-lg border border-light-outline-variant bg-light-surface-container-low px-3.5 py-2.5 font-body text-body-md text-light-on-surface focus:border-dark-secondary-container focus:bg-light-background focus:outline-none"
                    placeholder="you@company.com"
                  />
                </label>

                <label className="flex flex-col gap-1.5">
                  <span className="font-label text-label-lg text-light-on-surface">Password</span>
                  <input
                    type="password"
                    autoComplete="current-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Any password works for prototype"
                    className="w-full rounded-lg border border-light-outline-variant bg-light-surface-container-low px-3.5 py-2.5 font-body text-body-md text-light-on-surface focus:border-dark-secondary-container focus:bg-light-background focus:outline-none"
                  />
                </label>

                {error ? (
                  <p role="alert" className="font-body text-body-sm text-light-error">
                    {error}
                  </p>
                ) : null}

                <button
                  type="submit"
                  className="inline-flex items-center justify-center gap-2 rounded-full bg-dark-secondary-container px-5 py-3 font-label text-label-lg text-dark-on-secondary-container hover:opacity-90 transition-opacity duration-state-change ease-state-change cursor-pointer"
                >
                  <span>Enter Reoship workspace</span>
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </button>
              </form>

              <div className="pt-3 border-t border-light-outline-variant flex items-center justify-between gap-2 text-light-on-surface-variant">
                <span className="font-mono text-mono-xs">
                  UI prototype · No credentials stored on server
                </span>
                <Link
                  to="/"
                  className="font-body text-body-sm text-light-primary hover:underline whitespace-nowrap"
                >
                  Back home
                </Link>
              </div>
            </div>
          </div>
        </div>
      </main>

      <SiteFooter />
    </div>
  );
}
