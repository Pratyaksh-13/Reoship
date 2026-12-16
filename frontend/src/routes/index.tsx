import { useEffect, useRef } from "react";
import { createFileRoute } from "@tanstack/react-router";

import { SiteFooter, SiteHeader } from "@/components/reoship-site";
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

  useEffect(() => {
    const form = root.current?.querySelector("form");
    if (!form) return;
    const submit = (event: Event) => {
      event.preventDefault();
      const email = form.querySelector<HTMLInputElement>('input[type="email"]')?.value.trim() ?? "";
      void navigate({ to: "/waitlist", search: { email } });
    };
    form.addEventListener("submit", submit);
    return () => form.removeEventListener("submit", submit);
  }, [navigate]);

  return (
    <div className="min-h-screen text-foreground">
      <div className="scroll-progress" aria-hidden="true" />
      <SiteHeader />
      <main ref={root} className="stitch-home" dangerouslySetInnerHTML={{ __html: markup }} />
      <SiteFooter />
    </div>
  );
}
