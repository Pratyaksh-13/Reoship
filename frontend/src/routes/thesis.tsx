import { createFileRoute } from "@tanstack/react-router";
import { SiteFooter, SiteHeader } from "@/components/reoship-site";
import markup from "@/stitch-thesis.html?raw";

export const Route = createFileRoute("/thesis")({
  head: () => ({ meta: [{ title: "Our thesis | Reoship" }] }),
  component: Thesis,
});

function Thesis() {
  return (
    <div className="min-h-screen text-foreground">
      <SiteHeader />
      <main dangerouslySetInnerHTML={{ __html: markup }} />
      <SiteFooter />
    </div>
  );
}
