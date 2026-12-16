import { useRef } from "react";
import { createFileRoute } from "@tanstack/react-router";

import { SiteFooter, SiteHeader } from "@/components/reoship-site";
import { useStitchEnhancements } from "@/lib/stitch-enhancements";
import markup from "@/stitch-thesis.html?raw";

export const Route = createFileRoute("/thesis")({
  head: () => ({
    meta: [
      { title: "Our thesis | Reoship" },
      {
        name: "description",
        content:
          "Why global marine logistics needs one automated operating layer from request to confirmed delivery.",
      },
      { property: "og:title", content: "Our thesis | Reoship" },
      {
        property: "og:description",
        content:
          "Why global marine logistics needs one automated operating layer from request to confirmed delivery.",
      },
      { property: "og:type", content: "website" },
    ],
  }),
  component: Thesis,
});

function Thesis() {
  const root = useRef<HTMLElement>(null);
  useStitchEnhancements(root);

  return (
    <div className="min-h-screen text-foreground stitch-scope">
      <SiteHeader />
      <main ref={root} className="stitch-thesis" dangerouslySetInnerHTML={{ __html: markup }} />
      <SiteFooter />
    </div>
  );
}
