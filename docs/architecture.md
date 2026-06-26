# GardenPlanner Architecture

## System Overview

GardenPlanner is organized as a TypeScript monorepo:

- `apps/web`: React/Vite frontend.
- `apps/api`: Express API.
- `packages/shared`: typed domain contracts and plant catalog.
- `packages/engine`: deterministic planning engine, calendar generation, climate lookup.
- `db`: Postgres schema.

The engine is intentionally shared by web and API. The web can produce immediate previews without waiting on the network, while the API can generate authoritative saved plans and reports.

```mermaid
flowchart LR
  User["User"]
  Web["React Web App"]
  API["Express API"]
  Engine["Optimization Engine"]
  Catalog["Plant Catalog"]
  DB["Postgres"]
  Reports["PDF Report Renderer"]
  Climate["Climate Provider Interface"]

  User --> Web
  Web --> Engine
  Web --> API
  API --> Engine
  Engine --> Catalog
  API --> DB
  API --> Reports
  API --> Climate
```

## Frontend

The first screen is the usable planner, not a landing page. It includes:

- Aerial sketch upload for PNG, JPG, and JPEG.
- SVG drawing canvas with rectangle, polygon, circle, and freehand tools.
- Manual feature labels for house, lawn, beds, water, trees, paths, fences, shade, and structures.
- Compass rotation used by the sun model.
- Goal selection, soil controls, maintenance preferences, harvest/aesthetic options, and optimization weights.
- Interactive plan map with clickable plant placements.
- Planting calendar, climate dashboard, report/shopping tab, and free-tier ad placement.

## Backend

The API exposes:

- Auth: register, login, password reset workflow seam.
- Subscription: free/premium state and Stripe-ready architecture seam.
- Catalog: tier-filtered plants.
- Climate: deterministic lookup.
- Gardens: save active gardens with free-tier limit.
- Plans: generate optimized layouts.
- Reports: Premium PDF report generation.

The current local store is in-memory for fast development. The schema in `db/schema.sql` defines the production Postgres model.

## Database Schema

Core tables:

- `users`
- `password_reset_tokens`
- `subscriptions`
- `gardens`
- `property_features`
- `plant_catalog`
- `generated_plans`
- `plant_placements`
- `planting_calendar_items`
- `report_jobs`
- `audit_events`

JSONB is used where the product benefits from schema evolution, such as climate payloads, user preferences, engine score breakdowns, and plan snapshots. Placement and calendar records are normalized for reporting, analytics, and future editor workflows.

## Optimization Engine

The planner does not use random generation or prompt-based recommendations.

Pipeline:

1. Convert user sketch features into normalized property geometry.
2. Derive viable planning beds from garden-bed, lawn, or property regions.
3. Sample deterministic planting slots within usable geometry.
4. Estimate sun exposure using compass rotation, southern exposure, afternoon exposure, and shade-casting features.
5. Filter plants by hardiness zone and minimum soil/sun viability.
6. Score candidates with weighted objectives:
   - Yield
   - Companion planting
   - Pollinator value
   - Seasonal coverage
   - Biodiversity
   - Aesthetic fit
   - Space utilization
7. Penalize:
   - Maintenance cost
   - Water demand
   - Plant conflicts
   - Disease-family clustering
   - Shading mismatch
8. Run a deterministic beam search that keeps the best layout states while adding plant placements.
9. Generate explanations, shopping list, and planting calendar.

## Plant Database

Each plant includes:

- Name and scientific name
- Category and tier access
- Hardiness zones
- Sun, soil, pH, water, size, and root depth
- Companion and antagonist relationships
- Pollinator, edibility, bloom, harvest, native range, deer resistance, pest susceptibility
- Days to maturity, maintenance, estimated cost, yield, beauty, biodiversity, disease families

Free tier exposes a useful starter set. Premium exposes the full catalog.

## Auth And Subscription

Authentication uses hashed passwords and JWT sessions. Password reset is represented as an API seam and schema table; production should wire it to an email provider and short-lived hashed tokens.

Subscriptions use a `tier` on the user and a normalized `subscriptions` table. The development endpoint `/api/subscription/simulate` exists for local testing. Production should replace it with:

- Stripe Checkout session creation.
- Stripe customer portal.
- Webhook processing for subscription lifecycle events.
- Entitlement checks derived from subscription status.

## Reports

Premium reports are generated server-side with PDFKit:

- Garden design report
- Planting calendar report
- Shopping report schema support

The schema includes `report_jobs` so report generation can later move to asynchronous workers and object storage.

## Scaling Plan

For tens of thousands of users:

- Run web as static assets on CDN.
- Run API as horizontally scaled containers.
- Use Postgres with connection pooling and read replicas when needed.
- Move report rendering to a queue worker.
- Cache plant catalog and climate lookups.
- Store uploaded sketches in object storage.
- Add observability for plan generation latency and error rates.
- Version the engine and store generated plan snapshots for reproducibility.
