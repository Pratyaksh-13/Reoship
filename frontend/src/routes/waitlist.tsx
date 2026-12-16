import { useEffect, useRef } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";

import { SiteFooter, SiteHeader } from "@/components/reoship-site";
import markup from "@/stitch-waitlist.html?raw";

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
  const root = useRef<HTMLElement>(null);

  useEffect(() => {
    const form = root.current?.querySelector("form");
    const input = form?.querySelector("input");
    const button = form?.querySelector("button");
    const confirm = root.current?.querySelector<HTMLElement>("#waitlist-confirm");
    const error = root.current?.querySelector<HTMLElement>("#waitlist-error");
    if (!form || !input || !button || !confirm || !error) return;
    if (email) input.value = email;

    const submit = async (event: Event) => {
      event.preventDefault();
      error.textContent = "";
      button.disabled = true;
      try {
        const response = await fetch(`${import.meta.env["VITE_API_URL"] ?? ""}/api/waitlist`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ email: input.value.trim() }),
        });
        if (!response.ok) throw new Error(String(response.status));
        confirm.hidden = false;
        form.hidden = true;
      } catch {
        button.disabled = false;
        error.textContent = "We couldn’t send your request. Please email contact@reoship.com.";
      }
    };
    form.addEventListener("submit", submit);
    return () => form.removeEventListener("submit", submit);
  }, [email]);

  return (
    <div className="min-h-screen text-foreground">
      <SiteHeader />
      <main ref={root} dangerouslySetInnerHTML={{ __html: markup }} />
      <SiteFooter />
    </div>
  );
}
