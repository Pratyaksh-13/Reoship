import { Link, createFileRoute } from "@tanstack/react-router";
import { SiteFooter, SiteHeader } from "@/components/reoship-site";

export const Route = createFileRoute("/thesis")({
  head: () => ({ meta: [{ title: "Our thesis | Reoship" }] }),
  component: Thesis,
});

const paragraphs = [
  "Global marine logistics still runs on emergencies: a freight forwarder gone silent, a refrigerated container held at port customs, or a terminal slot closing before cargo arrives. Every team fights these delays with the exact same manual tools: scattered emails, urgent phone calls, outdated spreadsheets, and guesswork.",
  "Sailing schedules and berth windows shift daily, yet moving a single marine shipment still requires dozens of disconnected handoffs. Coordinators message fifteen to twenty suppliers and carriers just to get a few usable quotes, spend days chasing revised tariffs, and watch bookings fail on cutoff times, cold chain capacity, or minimum volume rules.",
  "Once cargo is booked, the real friction begins across ocean transit, customs brokerage, port drayage, and terminal receiving. Each party operates in its own portal with separate paperwork and payment terms, so every crate passes through six or seven hands while visibility and accountability break down at every step.",
  "None of this coordination is core maritime operations, yet all of it falls on your team. Reoship replaces that fragmented chain with one automated operating layer that verifies specs, compares true landed routes, settles every party in one payment, and delivers cargo on schedule.",
];

function Thesis() {
  return (
    <div className="min-h-screen text-foreground">
      <SiteHeader />
      <main className="site-container thesis">
        <h1 className="section-heading">Our Thesis</h1>
        {paragraphs.map((text) => <p key={text}>{text}</p>)}
        <Link to="/waitlist" className="button-primary">Join the waitlist</Link>
      </main>
      <SiteFooter />
    </div>
  );
}
