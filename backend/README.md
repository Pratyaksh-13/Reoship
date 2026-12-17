# Reoship Backend

Persistent Node.js 24 + SQLite (`node:sqlite`) backend implementing the 9-stage marine procurement workflow:

`REQUEST → VERIFY → MATCH → COMPARE → APPROVE → PAY → CHECK → SHIP → DELIVER`

## Database Setup & Migrations

No external database server is required locally; SQLite is built into Node.js 24 (`node:sqlite`).

```sh
cd backend
npm run migrate   # Applies SQL migrations in backend/migrations/
npm run seed      # Seeds demo buyer, suppliers, and admin accounts
npm run dev       # Starts API server on http://localhost:8000
```

## Demo Accounts (Seeded)

| Role | Email | Password |
|------|-------|----------|
| Buyer | `buyer@reoship.com` | `reoship-buyer-123` |
| Supplier | `supplier@harborline.com` | `reoship-supplier-123` |
| Admin | `admin@reoship.com` | `reoship-admin-123` |

## Environment Variables

- `PORT` (default `8000`): HTTP server port
- `REOSHIP_DB_PATH` (default `backend/data/reoship.db`): SQLite database file path
- `FRONTEND_ORIGIN` (default `http://localhost:3000`): Allowed CORS origin
- `PAY_SIGNING_SECRET`: HMAC secret for server-side payment verification tokens
- `STRIPE_SECRET_KEY` *(optional)*: Enables live Stripe PaymentIntents instead of Sandbox adapter
- `SHIPPING_API_URL` & `SHIPPING_API_KEY` *(optional)*: Enables external carrier dispatch API
- `PLM_API_URL` & `PLM_API_TOKEN` *(optional)*: Enables external PLM BOM import

## API Endpoints

- `GET /api/health`
- `POST /api/auth/register`, `POST /api/auth/login`, `POST /api/auth/logout`, `GET /api/auth/me`
- `POST /api/waitlist`
- `POST /api/plm/import`
- `GET /api/suppliers`, `GET /api/notifications`
- `GET /api/requisitions/latest-summary`
- `GET /api/requisitions`, `POST /api/requisitions`, `GET /api/requisitions/:id`
- `POST /api/requisitions/:id/verify`
- `POST /api/requisitions/:id/match`
- `POST /api/requisitions/:id/quotes`
- `POST /api/requisitions/:id/approve`
- `POST /api/requisitions/:id/pay/initiate`, `POST /api/requisitions/:id/pay/verify`
- `POST /api/requisitions/:id/check`
- `POST /api/requisitions/:id/ship`
- `POST /api/requisitions/:id/deliver`

## Testing

```sh
cd backend
npm test
```

## Deployment

Deploy `backend/` as a standalone Node 24 service (e.g., Railway, Render, Fly.io) with persistent disk mounted at `REOSHIP_DB_PATH` and set `VITE_API_URL` in the Vercel frontend project to the deployed backend URL.
