import { useEffect, useRef } from "react";
import { createFileRoute } from "@tanstack/react-router";

import { SiteFooter, SiteHeader } from "@/components/reoship-site";
import { useStitchEnhancements } from "@/lib/stitch-enhancements";
import { validateWorkEmail } from "@/lib/waitlist-validation";
import markup from "@/stitch-home.html?raw";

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
  const root = useRef<HTMLElement>(null);

  useStitchEnhancements(root);

  useEffect(() => {
    const form = root.current?.querySelector<HTMLFormElement>("#landing-waitlist-form");
    const input = form?.querySelector<HTMLInputElement>("#landing-waitlist-email");
    const errorEl = root.current?.querySelector<HTMLElement>("#landing-waitlist-error");
    if (!form || !input) return;

    const clearError = () => {
      if (errorEl) {
        errorEl.textContent = "";
        errorEl.hidden = true;
      }
      input.removeAttribute("aria-invalid");
    };

    const submit = (event: Event) => {
      event.preventDefault();
      const email = input.value.trim();
      const validationError = validateWorkEmail(email);
      if (validationError) {
        if (errorEl) {
          errorEl.textContent = validationError;
          errorEl.hidden = false;
        }
        input.setAttribute("aria-invalid", "true");
        input.focus();
        return;
      }
      clearError();
      void navigate({ to: "/waitlist", search: { email } });
    };

    input.addEventListener("input", clearError);
    form.addEventListener("submit", submit);
    return () => {
      input.removeEventListener("input", clearError);
      form.removeEventListener("submit", submit);
    };
  }, [navigate]);

  return (
    <div className="min-h-screen text-foreground stitch-scope">
      <SiteHeader />
      <main ref={root} className="stitch-home" dangerouslySetInnerHTML={{ __html: markup }} />
      <SiteFooter />
    </div>
  );
}
