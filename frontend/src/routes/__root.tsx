import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  Outlet,
  Link,
  createRootRouteWithContext,
  useRouter,
  useRouterState,
  HeadContent,
  Scripts,
  type ErrorComponentProps,
} from "@tanstack/react-router";
import { useEffect, type ReactNode } from "react";

import appCss from "../styles.css?url";
import { reportLovableError } from "../lib/lovable-error-reporting";
import { WaterRippleCanvas } from "../components/water-ripple";
import { CursorFollower } from "../components/cursor-follower";

function NotFoundComponent() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-light-inverse-surface px-4 text-light-inverse-on-surface">
      <div className="max-w-md text-center">
        <p className="font-mono text-mono-sm uppercase tracking-wider text-light-inverse-primary">
          404
        </p>
        <h1 className="mt-2 font-display text-display-md-mobile md:text-display-md text-light-inverse-on-surface">
          Page not found
        </h1>
        <p className="mt-3 font-body text-body-md text-dark-on-surface-variant">
          The page you&apos;re looking for doesn&apos;t exist or has been moved.
        </p>
        <div className="mt-6">
          <Link
            to="/"
            className="inline-flex items-center justify-center rounded-full bg-dark-secondary-container px-6 py-2.5 font-label text-label-lg text-dark-on-secondary-container transition-opacity duration-state-change ease-state-change hover:opacity-90"
          >
            Go home
          </Link>
        </div>
      </div>
    </div>
  );
}

function ErrorComponent({ error, reset }: ErrorComponentProps) {
  console.error(error);
  const router = useRouter();
  useEffect(() => {
    reportLovableError(error, { boundary: "tanstack_root_error_component" });
  }, [error]);

  return (
    <div className="flex min-h-screen items-center justify-center bg-light-inverse-surface px-4 text-light-inverse-on-surface">
      <div className="max-w-md text-center">
        <h1 className="font-display text-headline-lg text-light-inverse-on-surface">
          This page didn&apos;t load
        </h1>
        <p className="mt-2 font-body text-body-md text-dark-on-surface-variant">
          Something went wrong on our end. You can try refreshing or head back home.
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <button
            onClick={() => {
              router.invalidate();
              reset();
            }}
            className="inline-flex items-center justify-center rounded-full bg-dark-secondary-container px-5 py-2.5 font-label text-label-lg text-dark-on-secondary-container transition-opacity duration-state-change ease-state-change hover:opacity-90"
          >
            Try again
          </button>
          <a
            href="/"
            className="inline-flex items-center justify-center rounded-full border border-light-outline-variant px-5 py-2.5 font-label text-label-lg text-light-inverse-on-surface transition-colors duration-state-change ease-state-change hover:bg-light-primary"
          >
            Go home
          </a>
        </div>
      </div>
    </div>
  );
}

export const Route = createRootRouteWithContext<{ queryClient: QueryClient }>()({
  head: () => ({
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1" },
      { title: "Reoship | Marine supply, from request to delivery" },
      {
        name: "description",
        content: "One platform for cargo, marine supplies, fish and other shipments.",
      },
      { name: "author", content: "Reoship" },
      { property: "og:title", content: "Reoship | Marine supply, from request to delivery" },
      {
        property: "og:description",
        content: "One platform for cargo, marine supplies, fish and other shipments.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
    links: [
      {
        rel: "stylesheet",
        href: appCss,
      },
      { rel: "preconnect", href: "https://fonts.googleapis.com" },
      { rel: "preconnect", href: "https://fonts.gstatic.com", crossOrigin: "anonymous" },
      {
        rel: "stylesheet",
        href: "https://fonts.googleapis.com/css2?family=Funnel+Display:wght@600;700&family=Inter:wght@400;500;600;700&family=JetBrains+Mono:wght@500&display=swap",
      },
      {
        rel: "stylesheet",
        href: "https://fonts.googleapis.com/css2?family=Material+Symbols+Outlined:wght,FILL@100..700,0..1&display=block",
      },
      { rel: "icon", href: "/favicon.svg", type: "image/svg+xml" },
    ],
  }),
  shellComponent: RootShell,
  component: RootComponent,
  notFoundComponent: NotFoundComponent,
  errorComponent: ErrorComponent,
});

function RootShell({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <head>
        <HeadContent />
      </head>
      <body className="antialiased selection:bg-dark-primary-container selection:text-dark-on-primary-container">
        {children}
        <Scripts />
      </body>
    </html>
  );
}

function ScrollProgressBar() {
  const pathname = useRouterState({ select: (state) => state.location.pathname });

  useEffect(() => {
    const bar = document.getElementById("reoship-scroll-progress");
    if (!bar) return;

    let rafId = 0;
    const update = () => {
      rafId = 0;
      const doc = document.documentElement;
      const maxScroll = Math.max(0, doc.scrollHeight - window.innerHeight);
      const progress = maxScroll > 0 ? Math.min(1, Math.max(0, window.scrollY / maxScroll)) : 0;
      bar.style.transform = `scaleX(${progress})`;
    };

    const onScroll = () => {
      if (!rafId) rafId = window.requestAnimationFrame(update);
    };

    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll, { passive: true });
    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, [pathname]);

  return <div id="reoship-scroll-progress" className="scroll-progress" aria-hidden="true" />;
}

function RootComponent() {
  const { queryClient } = Route.useRouteContext();

  return (
    <QueryClientProvider client={queryClient}>
      <ScrollProgressBar />
      <WaterRippleCanvas />
      <CursorFollower />
      {/* Required: nested routes render here. Removing <Outlet /> breaks all child routes. */}
      <Outlet />
    </QueryClientProvider>
  );
}
