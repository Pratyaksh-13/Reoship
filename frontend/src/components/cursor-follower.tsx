import { useEffect, useRef } from "react";

const INTERACTIVE_SELECTOR =
  'a, button, input, select, textarea, [role="button"], .stitch-card, article';

/**
 * Renders a subtle, non-blocking maritime cursor halo on fine-pointer desktop devices,
 * inspired by Waybill.to's tactile hover feedback.
 */
export function CursorFollower() {
  const ringRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const ring = ringRef.current;
    if (!ring) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    if (!window.matchMedia("(hover: hover) and (pointer: fine)").matches) return;

    let targetX = -100;
    let targetY = -100;
    let currentX = -100;
    let currentY = -100;
    let visible = false;
    let hovering = false;
    let pressing = false;
    let rafId = 0;

    function updateState(target: EventTarget | null) {
      const el = target instanceof Element ? target : null;
      const isInteractive = Boolean(el?.closest(INTERACTIVE_SELECTOR));
      if (isInteractive !== hovering) {
        hovering = isInteractive;
        ring?.classList.toggle("is-hovering", hovering);
      }
    }

    function onPointerMove(event: PointerEvent) {
      targetX = event.clientX;
      targetY = event.clientY;
      if (!visible) {
        currentX = targetX;
        currentY = targetY;
        visible = true;
        ring?.classList.add("is-visible");
      }
      updateState(event.target);
    }

    function onPointerDown() {
      pressing = true;
      ring?.classList.add("is-pressing");
    }

    function onPointerUp() {
      pressing = false;
      ring?.classList.remove("is-pressing");
    }

    function onPointerLeave() {
      visible = false;
      hovering = false;
      pressing = false;
      ring?.classList.remove("is-visible", "is-hovering", "is-pressing");
    }

    function tick() {
      rafId = window.requestAnimationFrame(tick);
      if (!visible || !ring) return;
      currentX += (targetX - currentX) * 0.22;
      currentY += (targetY - currentY) * 0.22;
      const scale = pressing ? 0.85 : hovering ? 1.55 : 1;
      ring.style.transform = `translate3d(${currentX}px, ${currentY}px, 0) translate(-50%, -50%) scale(${scale})`;
    }

    window.addEventListener("pointermove", onPointerMove, { passive: true });
    window.addEventListener("pointerdown", onPointerDown, { passive: true });
    window.addEventListener("pointerup", onPointerUp, { passive: true });
    document.documentElement.addEventListener("mouseleave", onPointerLeave);
    rafId = window.requestAnimationFrame(tick);

    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("pointerdown", onPointerDown);
      window.removeEventListener("pointerup", onPointerUp);
      document.documentElement.removeEventListener("mouseleave", onPointerLeave);
    };
  }, []);

  return <div ref={ringRef} className="cursor-follower" aria-hidden="true" />;
}
