# Reoship Codebase Map

> Architectural analysis of the Reoship repository performed before making any source-code edits. Every claim below is verified from actual file contents, imports, and configuration files.

---

## 1. Complete Project Directory Structure

```text
Reoship/
├── .gitignore
├── README.md
└── frontend/
    ├── .env.example
    ├── .gitignore
    ├── .prettierignore
    ├── .prettierrc
    ├── AGENTS.md
    ├── bun.lock
    ├── bunfig.toml
    ├── components.json
    ├── eslint.config.js
    ├── package.json
    ├── README.md
    ├── tsconfig.json
    ├── vite.config.ts
    ├── vitest.config.ts
    ├── public/
    │   ├── favicon.svg
    │   └── robots.txt
    └── src/
        ├── router.tsx
        ├── routeTree.gen.ts
        ├── server.ts
        ├── start.ts
        ├── styles.css
        ├── components/
        │   ├── reoship-site.tsx
        │   └── ui/                    (46 shadcn/ui Radix primitive wrappers)
        │       ├── accordion.tsx ... tooltip.tsx
        ├── hooks/
        │   └── use-mobile.tsx
        ├── lib/
        │   ├── error-capture.ts
        │   ├── error-page.ts
        │   ├── lovable-error-reporting.ts
        │   ├── utils.ts
        │   └── waitlist-validation.ts
        ├── routes/
        │   ├── README.md
        │   ├── __root.tsx
        │   ├── index.tsx
        │   └── waitlist.tsx
        └── test/
            ├── app-routing.test.tsx
            ├── setup.ts
            └── waitlist-validation.test.ts
```

**Note:** There is currently **no `backend/` directory**, **no database**, **no API endpoints**, and **no authentication layer** in the repository. `README.md` notes that `backend/` is planned for later.

---

## 2. Architecture Overview

- **Type:** Standalone React 19 + TanStack Start SSR frontend, styled with Tailwind CSS v4 + custom CSS (`src/styles.css`), bundled with Vite 8 and Nitro (`preset: "vercel"`).
- **Routing:** File-based routing via TanStack Router (`src/routes/`). `routeTree.gen.ts` is auto-generated.
- **State & Data:** `@tanstack/react-query` (`QueryClient`) is instantiated per request in `src/router.tsx` and provided in `src/routes/__root.tsx`, though no queries or mutations are currently defined. Form state uses local React `useState`.
- **Backend / API Communication:** None active. `vite.config.ts` proxies `/api` to `VITE_DEV_API_URL` (default `http://localhost:8000`) during local development. The waitlist form validates client-side and flips local `submitted` state to `true` without sending a network request.
- **Database & Models:** None exist in the repository.
- **Authentication:** None exists. `src/start.ts` includes a comment noting how `attachSupabaseAuth` could be added if Lovable Cloud or Supabase is connected later.
- **External Services:** Google Fonts (`DM Sans` and `Space Grotesk`) loaded via `<link>` in `src/routes/__root.tsx`; optional Lovable preview telemetry hooks (`window.__lovableEvents`, `window.__lovableReportRuntimeError`) called defensively in `src/lib/lovable-error-reporting.ts`.

---

## 3. File-by-File Responsibility Explanation

### Root Files
- **`.gitignore`**: Ignores OS/editor files, `.env*` (except `.env.example`), build artifacts (`dist/`, `.output/`, `.nitro/`, `.tanstack/`, `.vercel/`, `.wrangler/`, `node_modules/`), and future Python backend artifacts.
- **`README.md`**: High-level repo overview, frontend local dev instructions (`bun install`, `bun run dev`), test/build commands, and Vercel deployment instructions.

### Frontend Configuration & Metadata
- **`frontend/package.json`**: Package metadata (`reoship-frontend`), scripts (`dev`, `build`, `build:dev`, `preview`, `lint`, `format`, `test`, `test:watch`), dependencies (React 19, TanStack Router/Start/Query, Tailwind v4, Zod 4, Lucide icons, Radix UI primitives, shadcn ecosystem).
- **`frontend/vite.config.ts`**: Uses `@lovable.dev/vite-tanstack-config` `defineConfig`. Sets Nitro preset to `"vercel"`, points TanStack Start SSR entry to `src/server.ts`, and configures `/api` dev proxy to `VITE_DEV_API_URL || "http://localhost:8000"`.
- **`frontend/vitest.config.ts`**: Configures Vitest with `jsdom`, `globals: true`, setup file `./src/test/setup.ts`, and `@` path alias.
- **`frontend/tsconfig.json`**: Strict TypeScript config (`strict`, `noUncheckedIndexedAccess`, `exactOptionalPropertyTypes`, `noImplicitReturns`, `noPropertyAccessFromIndexSignature`, `@/*` -> `./src/*`, `noEmit: true`).
- **`frontend/eslint.config.js`**: ESLint flat config with TypeScript-ESLint, React Hooks, React Refresh, Prettier, and `no-restricted-imports` blocking `server-only`. Note: `@typescript-eslint/no-unused-vars` is set to `"off"`.
- **`frontend/components.json`**: shadcn/ui configuration (`new-york` style, `slate` base color, CSS variables enabled, Lucide icons, aliases).
- **`frontend/.env.example`**: Documents `VITE_API_URL` (optional production API base URL) and `VITE_DEV_API_URL` (optional dev proxy target, default `http://localhost:8000`).
- **`frontend/public/favicon.svg`**, **`frontend/public/robots.txt`**: Static assets.

### Application Entry Points & Core Infrastructure
- **`frontend/src/server.ts`**: Custom SSR server entry referenced by `vite.config.ts`. Imports `error-capture.ts`, lazily imports `@tanstack/react-start/server-entry`, wraps `fetch()`, detects h3-swallowed 500 JSON error bodies (`{ unhandled: true, message: "HTTPError" }`), logs recovered errors, and returns HTML from `renderErrorPage()`.
- **`frontend/src/start.ts`**: TanStack Start instance (`startInstance`). Registers global `requestMiddleware`: `errorMiddleware` (catches thrown errors without `statusCode` and renders the fallback error page) and `csrfMiddleware` (protects `serverFn` handlers from CSRF).
- **`frontend/src/router.tsx`**: Exports `getRouter()`, creating a fresh `QueryClient` per request and wiring TanStack Router with `routeTree`, `context: { queryClient }`, `scrollRestoration: true`, and `defaultPreloadStaleTime: 0`.
- **`frontend/src/routeTree.gen.ts`**: Auto-generated route tree registering `/` (`index.tsx`) and `/waitlist` (`waitlist.tsx`) under `__root.tsx`. Never edit manually.
- **`frontend/src/styles.css`**: Single stylesheet containing Tailwind v4 `@import`s, `@theme inline` token mappings, `:root` and `.dark` oklch color tokens (`--navy`, `--ocean`, `--ocean-hover`, `--aqua`, `--foam`), and all custom layout/component CSS classes for the header, hero, fragmented collage, 9-step grid, early-access panel, footer, waitlist form, and responsive breakpoints (`900px`, `720px`, `520px`, plus `prefers-reduced-motion`).

### Routes (`frontend/src/routes/`)
- **`__root.tsx`**: Root route and HTML shell (`RootShell`, `RootComponent`). Sets global `<meta>` tags (using `|` instead of em-dashes), Google Fonts `<link>`s, `styles.css`, and favicon. Wraps `<Outlet />` in `QueryClientProvider`. Defines `NotFoundComponent` (404 page) and `ErrorComponent` (calls `reportLovableError`).
- **`index.tsx`**: Landing page route (`/`). Defines route `<head>` metadata (using `|`). Renders:
  1. `SiteHeader`
  2. Hero section (`Marine supply,` / `from request` / `to delivery.` with `to delivery.` on one line, description, CTAs, `HarborIllustration`)
  3. Dark contrast workflow section (`.section-today`: `How things work today`, `.chaos-board` scattered card collage with portal tabs, email/chat/spreadsheet/portal/call/finance cards, amber sticky note, metric pills, and `reoship` tag)
  4. 9-step workflow section (`#how-it-works`, maps `steps` array: Request, Verify, Match, Compare, Approve, Pay, Check, Ship, Deliver)
  5. Early-access email form (`#early-access`) with inline regex validation navigating to `/waitlist?email=...`
  6. `SiteFooter`
- **`waitlist.tsx`**: Waitlist route (`/waitlist`). Accepts optional `?email=` search param validated via Zod. Renders `SiteHeader`, a 7-field form (`name`, `email`, `company`, `phone`, `role`, `mainPort`, `needs`), validates via `validateWaitlist()`, shows inline errors or a client-side confirmation state, and renders `SiteFooter`.

### Components (`frontend/src/components/`)
- **`reoship-site.tsx`**: Shared site components:
  - `ReoshipLogo({ inverse })`: Anchor/wave SVG logo + `Reoship` wordmark linked to `/`.
  - `SiteHeader()`: Sticky navbar with `How it works` and `Join the waitlist` CTA (Contact links removed for now), plus mobile menu drawer state (`menuOpen`).
  - `SiteFooter()`: Dark navy footer (`id="contact"`) with inverse logo, tagline, `hello@reoship.com`, LinkedIn, and `Connect` mailto link.
  - `HarborIllustration()`: Flat inline SVG cargo vessel and port crane illustration.
- **`ui/*.tsx`** (46 files): Standard shadcn/ui Radix wrappers. Currently **unused** by the active routes and `reoship-site.tsx`.

### Library Helpers & Hooks
- **`lib/waitlist-validation.ts`**: Exports `WaitlistRole`, `WaitlistValues`, `WaitlistField`, `WaitlistErrors`, and `validateWaitlist(values)` checking required `name`, valid `email`, `company`, and `role`.
- **`lib/error-capture.ts`**: Side-effect module that wraps `console.error`, listens to global `error`/`unhandledrejection` events, expands error cause chains (`describeError`), and keeps the last captured error for 5 seconds (`consumeLastCapturedError`).
- **`lib/error-page.ts`**: Exports `renderErrorPage()` returning a standalone HTML 500 fallback page.
- **`lib/lovable-error-reporting.ts`**: Exports `reportLovableError(error, context)` forwarding React error boundary failures to optional Lovable preview globals.
- **`lib/utils.ts`**: Exports `cn(...inputs)` (`clsx` + `tailwind-merge`). Only imported by unused `components/ui/*` files.
- **`hooks/use-mobile.tsx`**: Responsive viewport hook (`useIsMobile`). Currently **unused** by active routes/components.

### Tests (`frontend/src/test/`)
- **`setup.ts`**: Vitest setup file (imports jest-dom matchers).
- **`app-routing.test.tsx`**: Verifies `/` resolves to a route other than `rootRouteId`.
- **`waitlist-validation.test.ts`**: Unit tests `validateWaitlist()` for missing/invalid required fields and valid minimal input.

---

## 4. Major Dependencies & Execution Flow

### Dependency Map
```text
vite.config.ts -> src/server.ts -> lib/error-capture.ts
                                -> lib/error-page.ts
                                -> @tanstack/react-start/server-entry

src/start.ts -> lib/error-page.ts

src/router.tsx -> src/routeTree.gen.ts -> routes/__root.tsx -> styles.css
                                                            -> lib/lovable-error-reporting.ts
                                       -> routes/index.tsx -> components/reoship-site.tsx
                                       -> routes/waitlist.tsx -> components/reoship-site.tsx
                                                              -> lib/waitlist-validation.ts

src/test/app-routing.test.tsx -> src/routeTree.gen.ts
src/test/waitlist-validation.test.ts -> lib/waitlist-validation.ts
```

### Main Execution Flows
1. **SSR Request:** Incoming HTTP request -> `src/server.ts` `fetch()` -> TanStack Start server entry -> `startInstance` middleware (`errorMiddleware`, `csrfMiddleware`) -> `getRouter()` (`QueryClient` + `routeTree`) -> `__root.tsx` + matched route (`/` or `/waitlist`) -> HTML response (normalized to `renderErrorPage()` if h3 swallows a 500).
2. **Early Access Funnel:** User enters email on `/` (`#early-access`) -> `handleEarlyAccess` validates email regex -> navigates to `/waitlist?email=<trimmedEmail>` -> `WaitlistPage` pre-fills `email` from `Route.useSearch()` -> user submits -> `validateWaitlist()` runs -> displays success confirmation state (no backend persistence yet).

---

## 5. Configuration & Environment Variables

- `VITE_DEV_API_URL`: Dev proxy target for `/api` in `frontend/vite.config.ts` (default `http://localhost:8000`).
- `VITE_API_URL`: Documented in `frontend/.env.example` for future production API calls (not yet referenced in code).

---

## 6. Unused, Duplicate, or Potentially Problematic Items (Do Not Delete)

1. **Unused UI library & helpers:** All 46 files under `frontend/src/components/ui/`, `frontend/src/hooks/use-mobile.tsx`, and `frontend/src/lib/utils.ts` are not imported by any active route or custom component.
2. **Placeholder metadata/links:**
   - `frontend/src/routes/__root.tsx` line 97 has `twitter:site` set to `@Lovable`.
   - `frontend/src/components/reoship-site.tsx` line 93 links to generic `https://www.linkedin.com`.
3. **No backend persistence:** Waitlist submission succeeds purely in client state; data is not sent to any API or stored.
4. **No Contact route:** Header `Contact` links were removed; `SiteFooter` still carries `id="contact"` and `hello@reoship.com`.

---

## 7. Quick Guide: Files to Edit for Common Tasks

| Task | Files |
|------|-------|
| Change navbar or footer links/logo | `frontend/src/components/reoship-site.tsx` |
| Edit landing page hero, workflow problem collage, 9 steps, or early access form | `frontend/src/routes/index.tsx`, `frontend/src/styles.css` |
| Modify page titles, meta tags, or fonts | `frontend/src/routes/__root.tsx`, `frontend/src/routes/index.tsx`, `frontend/src/routes/waitlist.tsx` |
| Update waitlist form fields or validation | `frontend/src/routes/waitlist.tsx`, `frontend/src/lib/waitlist-validation.ts`, `frontend/src/test/waitlist-validation.test.ts` |
| Add a new page/route | Create a file in `frontend/src/routes/` (auto-updates `routeTree.gen.ts`) |
| Adjust colors, typography, spacing, or responsive layout | `frontend/src/styles.css` |
| Connect to a real backend API | `frontend/vite.config.ts`, `frontend/.env.example`, `frontend/src/routes/waitlist.tsx` |

---

## 8. Change Log

### 2026-12-15
- **`.gitignore`**: Added `CODEBASE_SUMMARY.txt` so the local summary file stays untracked.
- **`frontend/src/components/reoship-site.tsx`**: Removed unused `Anchor` import; removed `Contact` hash links from desktop and mobile navigation in `SiteHeader`.
- **`frontend/src/routes/__root.tsx`**: Replaced em-dashes (`—`) with `|` in `title` and `og:title`.
- **`frontend/src/routes/index.tsx`**:
  - Replaced em-dashes (`—`) with `|` in `title` and `og:title`.
  - Updated hero `<h1>` lines to `Marine supply,` / `from request` / `to delivery.` so `to` and `delivery.` stay on one line.
  - Replaced the 4-card light notification collage with the dark `.section-today` / `.chaos-board` collage (no double words like `RE: RE:` and no em-dashes).
- **`frontend/src/styles.css`**:
  - Added `.section-today`, `.today-header`, `.chaos-board`, `.chaos-card`, `.chaos-sticky`, `.chaos-pill`, and responsive rules at `1020px` and `720px`.
  - Added `white-space: nowrap` on `.hero-title span` and tightened mobile hero font sizes.
  - Tightened `.site-container` width margin, `.hero-section`/`.section` padding, `.hero-grid`/`.section-header` gaps, `.eyebrow::before` indent, and mobile `.steps-grid`/`.step-card` left indentation.
- **Dependencies & Verification**: Ran `npm --prefix frontend install`; verified `tsc --noEmit -p frontend/tsconfig.json` (0 errors), `vitest run` (3/3 passed), and `vite build` (succeeded, `.vercel/output/nitro.json` generated).
