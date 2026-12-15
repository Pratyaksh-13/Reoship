# Reoship

Marine supply platform — from request to delivery.

## Repository Structure

- [`frontend/`](./frontend) — Web frontend (React, TanStack Start, Tailwind CSS), configured for standalone deployment on Vercel.
- `backend/` — *(Planned)* Backend service directory, kept separate from `frontend/` so each service can be developed, tested, and deployed independently.

## Local Development (Frontend)

```sh
cd frontend
bun install
bun run dev
```

When a local backend is added later (defaulting to `http://localhost:8000`, configurable via `VITE_DEV_API_URL` in `frontend/.env`), requests to `/api/*` in `vite dev` are proxied automatically.

## Testing & Verification

```sh
cd frontend
bun run test
bunx tsc --noEmit
bun run build
```

## Deploying Frontend Only to Vercel

Set the Vercel project **Root Directory** to `frontend` (or deploy from `frontend/` with the Vercel CLI). The Vite + Nitro configuration targets the `vercel` preset and emits `.vercel/output` cleanly without touching other directories in the repository.

