import { useState, type FormEvent } from "react";
import { Link, createFileRoute } from "@tanstack/react-router";
import { z } from "zod";

import { SiteFooter, SiteHeader } from "@/components/reoship-site";

export const Route = createFileRoute("/waitlist")({
  validateSearch: z.object({ email: z.string().optional() }),
  head: () => ({
    meta: [
      { title: "Join the Reoship waitlist" },
      {
        name: "description",
        content: "Get early access to Reoship, the clearer way to manage marine supply.",
      },
      { property: "og:title", content: "Join the Reoship waitlist" },
      {
        property: "og:description",
        content: "Get early access to Reoship, the clearer way to manage marine supply.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: WaitlistPage,
});

function WaitlistPage() {
  const { email } = Route.useSearch();
  const [value, setValue] = useState(email ?? "");
  const [error, setError] = useState("");
  const [status, setStatus] = useState<"idle" | "sending" | "done">("idle");

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const address = value.trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(address)) {
      setError("Enter a valid email address.");
      return;
    }
    setError("");
    setStatus("sending");
    try {
      const base = import.meta.env['VITE_API_URL'] ?? "";
      const response = await fetch(`${base}/api/waitlist`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: address }),
      });
      if (!response.ok) throw new Error(String(response.status));
      setStatus("done");
    } catch {
      setStatus("idle");
      setError("We couldn’t send your request. Please email contact@reoship.com.");
    }
  }

  return (
    <div className="min-h-screen text-foreground">
      <SiteHeader />
      <main className="waitlist-page">
        <div className="waitlist-card">
          <div className="waitlist-card-header">
            <h1 className="section-heading">Limited Access Only</h1>
            <p>Leave your work email to request early access.</p>
          </div>
          {status === "done" ? (
            <p role="status">Request received. We will reach out when a spot opens.</p>
          ) : (
            <form className="waitlist-solo" noValidate onSubmit={submit}>
              <label htmlFor="waitlist-email">Work email</label>
              <input id="waitlist-email" className="text-input" type="email" autoComplete="email"
                value={value} onChange={(e) => setValue(e.currentTarget.value)}
                aria-invalid={Boolean(error)} aria-describedby="waitlist-error" />
              <span id="waitlist-error" className="field-error" role="alert">{error}</span>
              <button className="button-primary" type="submit" disabled={status === "sending"}>
                {status === "sending" ? "Sending…" : "Join waitlist"}
              </button>
            </form>
          )}
          <Link to="/" className="nav-link">Back to home</Link>
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}
