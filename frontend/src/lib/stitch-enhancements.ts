import { useEffect, type RefObject } from "react";
import { useNavigate } from "@tanstack/react-router";

const INTERNAL_ROUTES = new Set(["/", "/thesis", "/waitlist", "/login", "/workspace", "/request"]);

/**
 * Enhances raw Stitch HTML containers with SPA link routing, smooth hash scrolling,
 * cross-browser staggered scroll reveals, and subtle cursor-tracked card sheen.
 */
export function useStitchEnhancements(containerRef: RefObject<HTMLElement | null>) {
  const navigate = useNavigate();

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const isFinePointer = window.matchMedia("(hover: hover) and (pointer: fine)").matches;

    // 1. Intercept internal navigation & hash links for seamless SPA transitions
    function handleClick(event: MouseEvent) {
      if (
        event.defaultPrevented ||
        event.metaKey ||
        event.ctrlKey ||
        event.shiftKey ||
        event.altKey
      ) {
        return;
      }
      const anchor = (event.target as Element | null)?.closest("a[href]");
      if (!anchor) return;
      const href = anchor.getAttribute("href");
      if (!href) return;

      if (href.startsWith("#")) {
        const target = document.getElementById(href.slice(1));
        if (target) {
          event.preventDefault();
          target.scrollIntoView({
            behavior: prefersReducedMotion ? "auto" : "smooth",
            block: "start",
          });
        }
        return;
      }

      if (INTERNAL_ROUTES.has(href)) {
        event.preventDefault();
        void navigate({
          to: href as "/" | "/thesis" | "/waitlist" | "/login" | "/workspace" | "/request",
        });
      }
    }

    container.addEventListener("click", handleClick);

    // 2. Mark cards & narrative blocks for interactive sheen and staggered scroll reveal
    const cards = Array.from(
      container.querySelectorAll<HTMLElement>(
        "article, [data-component-id='card-elevated'], .grid > .rounded-xl, .grid > .rounded-lg",
      ),
    );
    cards.forEach((card) => card.classList.add("stitch-card"));

    const revealTargets = Array.from(
      container.querySelectorAll<HTMLElement>(
        "section > div > div, section .grid > *, article > div > *, [data-stitch-reveal]",
      ),
    );

    if (prefersReducedMotion || typeof IntersectionObserver === "undefined") {
      revealTargets.forEach((el) => el.classList.add("is-revealed"));
    } else {
      revealTargets.forEach((el, index) => {
        // Keep top-of-page hero immediately crisp on initial paint
        const rect = el.getBoundingClientRect();
        if (rect.top < window.innerHeight * 0.92) {
          el.classList.add("stitch-reveal", "is-revealed");
        } else {
          el.classList.add("stitch-reveal");
          el.style.setProperty("--reveal-delay", `${Math.min((index % 5) * 45, 180)}ms`);
        }
      });

      const observer = new IntersectionObserver(
        (entries) => {
          for (const entry of entries) {
            if (entry.isIntersecting) {
              entry.target.classList.add("is-revealed");
              observer.unobserve(entry.target);
            }
          }
        },
        { threshold: 0.08, rootMargin: "0px 0px -40px 0px" },
      );

      revealTargets.forEach((el) => {
        if (!el.classList.contains("is-revealed")) observer.observe(el);
      });

      // Fallback safety: reveal everything if observer hasn't fired
      const cleanupObserver = () => observer.disconnect();

      // 3. Cursor-tracked radial sheen on cards (desktop fine pointer only)
      const cleanups: Array<() => void> = [cleanupObserver];
      if (isFinePointer) {
        const handlePointerMove = (event: PointerEvent) => {
          const card = (event.target as Element | null)?.closest<HTMLElement>(".stitch-card");
          if (!card) return;
          const rect = card.getBoundingClientRect();
          card.style.setProperty("--mx", `${((event.clientX - rect.left) / rect.width) * 100}%`);
          card.style.setProperty("--my", `${((event.clientY - rect.top) / rect.height) * 100}%`);
        };
        container.addEventListener("pointermove", handlePointerMove, { passive: true });
        cleanups.push(() => container.removeEventListener("pointermove", handlePointerMove));
      }

      return () => {
        container.removeEventListener("click", handleClick);
        cleanups.forEach((fn) => fn());
      };
    }

    return () => {
      container.removeEventListener("click", handleClick);
    };
  }, [containerRef, navigate]);
}
