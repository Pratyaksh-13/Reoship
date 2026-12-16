import header from "@/stitch-header.html?raw";
import footer from "@/stitch-footer.html?raw";

export function SiteHeader() {
  return <div className="sticky top-0 z-40" dangerouslySetInnerHTML={{ __html: header }} />;
}

export function SiteFooter() {
  return <div dangerouslySetInnerHTML={{ __html: footer }} />;
}
