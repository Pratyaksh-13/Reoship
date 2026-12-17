import { useEffect, useRef } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";

import { SiteFooter, SiteHeader } from "@/components/reoship-site";
import { useStitchEnhancements } from "@/lib/stitch-enhancements";
import { validateWorkEmail } from "@/lib/waitlist-validation";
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

function saveLocalWaitlistEntry(email: string) {
  try {
    const key = "reoship_waitlist_emails";
    const existing = JSON.parse(window.sessionStorage.getItem(key) || "[]") as string[];
    if (!existing.includes(email)) {
      existing.push(email);
      window.sessionStorage.setItem(key, JSON.stringify(existing));
    }
  } catch {
    // Ignore storage unavailability in private browsing
  }
}

function WaitlistPage() {
  const { email } = Route.useSearch();
  const root = useRef<HTMLElement>(null);

  useStitchEnhancements(root);

  useEffect(() => {
    const form = root.current?.querySelector<HTMLFormElement>("#waitlist-form");
    const input = form?.querySelector<HTMLInputElement>("#waitlist-email");
    const button = form?.querySelector<HTMLButtonElement>('button[type="submit"]');
    const buttonLabel = button?.querySelector<HTMLElement>("span");
    const confirm = root.current?.querySelector<HTMLElement>("#waitlist-confirm");
    const error = root.current?.querySelector<HTMLElement>("#waitlist-error");
    if (!form || !input || !button || !confirm || !error) return;

    if (email) input.value = email;
    confirm.hidden = true;
    form.hidden = false;

    const clearError = () => {
      error.textContent = "";
      error.hidden = true;
      input.removeAttribute("aria-invalid");
    };

    const showSuccess = (submittedEmail: string) => {
      saveLocalWaitlistEntry(submittedEmail);
      confirm.hidden = false;
      form.hidden = true;
      error.hidden = true;
    };

    const submit = async (event: Event) => {
      event.preventDefault();
      const address = input.value.trim();
      const validationError = validateWorkEmail(address);
      if (validationError) {
        error.textContent = validationError;
        error.hidden = false;
        input.setAttribute("aria-invalid", "true");
        input.focus();
        return;
      }

      clearError();
      button.disabled = true;
      if (buttonLabel) buttonLabel.textContent = "Joining…";

      const apiBase = (import.meta.env["VITE_API_URL"] ?? "").trim().replace(/\/$/, "");
      try {
        const response = await fetch(`${apiBase}/api/waitlist`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ email: address }),
        });

        const contentType = response.headers.get("content-type") ?? "";
        const isBackendMissing =
          !apiBase &&
          (response.status === 404 ||
            response.status === 405 ||
            !contentType.includes("application/json"));

        if (response.ok || isBackendMissing) {
          showSuccess(address);
          return;
        }
        throw new Error(String(response.status));
      } catch {
        if (!apiBase) {
          // Frontend-only mode before backend API is attached
          showSuccess(address);
          return;
        }
        button.disabled = false;
        if (buttonLabel) buttonLabel.textContent = "Join waitlist";
        error.textContent = "We couldn’t send your request. Please email contact@reoship.com.";
        error.hidden = false;
      }
    };

    input.addEventListener("input", clearError);
    form.addEventListener("submit", submit);
    return () => {
      input.removeEventListener("input", clearError);
      form.removeEventListener("submit", submit);
    };
  }, [email]);

  return (
    <div className="min-h-screen text-foreground stitch-scope">
      <SiteHeader />
      <main ref={root} className="stitch-waitlist" dangerouslySetInnerHTML={{ __html: markup }} />
      <SiteFooter />
    </div>
  );
}
