# GardenPlanner

GardenPlanner is a production-oriented SaaS foundation for consumer garden planning. It uses a structured horticultural database, climate lookup, geospatial reasoning, and a deterministic optimization engine. It does not use AI-generated garden recommendations.

## What Is Built

- React/Vite web application with upload/draw sketch tools, labels, compass rotation, goals, soil inputs, climate dashboard, optimized plan view, planting calendar, shopping list, and Premium report actions.
- Express API with registration, login, password reset seam, Stripe Checkout/Billing Portal/Webhook endpoints, climate lookup, plant catalog, garden save, plan generation, and PDF report endpoints.
- Shared TypeScript domain model and 100+ plant catalog with free-tier filtering.
- Deterministic optimization engine with beam search, climate/soil/sun fit, companion scoring, disease-family penalties, water/maintenance costs, and explainable placements.
- Postgres persistence layer, schema, and Docker Compose deployment.

## Local Development

```bash
npm install
cp .env.example .env
npm run dev
```

Web: http://localhost:5173  
API: http://localhost:8080

The API uses an in-memory store when `DATABASE_URL` is not set, so the product can run immediately. Set `DATABASE_URL` to persist accounts, gardens, generated plans, plant placements, planting calendars, and Stripe subscription state in Postgres.

For persistent local development:

```bash
npm run db:up
npm run db:seed:docker
npm run dev:db
```

Stripe is optional locally. Without `STRIPE_SECRET_KEY` and `STRIPE_PRICE_ID`, the API will keep running and return a setup message from billing endpoints. For local Stripe testing, put API-only secrets in `apps/api/.env.local`. Hosted Stripe Checkout redirects do not require the publishable key in the frontend.

## Docker

```bash
docker compose up --build
```

Web preview: http://localhost:4173  
API: http://localhost:8080  
Postgres: localhost:5432

## Key Files

- `apps/web/src/App.tsx` - main SaaS application UI.
- `apps/api/src/server.ts` - API, auth, subscription, reports.
- `packages/engine/src/index.ts` - planning engine and climate lookup.
- `packages/shared/src/plants.ts` - structured plant database.
- `packages/shared/src/types.ts` - shared contracts.
- `db/schema.sql` - relational production schema.
- `docs/architecture.md` - system architecture and scaling plan.
- `docs/api.md` - API specification.
- `docs/deployment.md` - Render deployment guide.
- `docs/roadmap.md` - development roadmap.

## Current Product Boundaries

- Climate lookup is a deterministic regional model with common city/ZIP fallbacks. It is designed to be replaced or augmented by NOAA, PRISM, Daymet, or a licensed climate provider.
- Subscription payments now have Stripe Checkout, Billing Portal, and webhook endpoints. The development-only simulation endpoint is disabled in production.
- Local API persistence is in-memory only when `DATABASE_URL` is omitted.
- PDF reports are generated server-side with PDFKit and gated to Premium.
