# GardenPlanner

GardenPlanner is a production-oriented SaaS foundation for consumer garden planning. It uses a structured horticultural database, climate lookup, geospatial reasoning, and a deterministic optimization engine. It does not use AI-generated garden recommendations.

## What Is Built

- React/Vite web application with upload/draw sketch tools, labels, compass rotation, goals, soil inputs, climate dashboard, optimized plan view, planting calendar, shopping list, and Premium report actions.
- Express API with registration, login, password reset seam, subscription tier simulation, climate lookup, plant catalog, garden save, plan generation, and PDF report endpoints.
- Shared TypeScript domain model and 100+ plant catalog with free-tier filtering.
- Deterministic optimization engine with beam search, climate/soil/sun fit, companion scoring, disease-family penalties, water/maintenance costs, and explainable placements.
- Postgres schema and Docker Compose deployment.

## Local Development

```bash
npm install
npm run dev
```

Web: http://localhost:5173  
API: http://localhost:8080

The API uses an in-memory store in local development so the product can run immediately. Docker Compose initializes Postgres with `db/schema.sql` for production-style deployment.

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
- `docs/roadmap.md` - development roadmap.

## Current Product Boundaries

- Climate lookup is a deterministic regional model with common city/ZIP fallbacks. It is designed to be replaced or augmented by NOAA, PRISM, Daymet, or a licensed climate provider.
- Subscription payments are represented by a tier endpoint for development. Replace with Stripe Checkout and webhook handling before launch.
- Local API persistence is in-memory; the Postgres schema is ready for a persistent store implementation.
- PDF reports are generated server-side with PDFKit and gated to Premium.
