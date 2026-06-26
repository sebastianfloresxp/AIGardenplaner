# GardenPlanner Development Roadmap

## Phase 1: Product Foundation

- Complete implemented sketch planner, deterministic engine, auth, tier gating, reports, and Docker deployment.
- Add persistent Postgres store implementation behind the existing API store interface.
- Add migrations with a tool such as Drizzle Kit, Prisma Migrate, or node-pg-migrate.
- Add automated unit tests for geometry, sun modeling, calendar generation, and scoring.
- Add Playwright coverage for sketch drawing, premium gating, and report flows.

## Phase 2: Launch-Ready SaaS

- Replace subscription simulation with Stripe Checkout, customer portal, and webhook-confirmed entitlements.
- Implement password reset email flow with hashed expiring tokens.
- Store uploaded sketches in S3-compatible object storage.
- Add account settings, garden archive/delete, and plan version history.
- Move PDF rendering to background jobs with object storage delivery.
- Add rate limiting, structured logs, metrics, and error tracking.

## Phase 3: Better Planning Science

- Integrate authoritative climate sources for frost dates, heat units, rainfall normals, and evapotranspiration.
- Add geocoding and USDA hardiness lookup by coordinates.
- Improve shade simulation with seasonal solar altitude, tree canopy radius, and structure height.
- Add crop rotation planning across years.
- Add succession planting optimization for continuous harvest.
- Add budget constraints and nursery availability imports.

## Phase 4: Premium Differentiation

- Expand plant catalog to 500+ plants with region-specific cultivars.
- Add professional PDF design maps with scalable vector property output.
- Add historical climate trend dashboard and risk overlays.
- Add formal/cottage/modern/native meadow design grammars.
- Add collaborative household and landscape designer accounts.

## Phase 5: Future Modules

- Pest identification.
- Disease diagnosis.
- AI photo analysis.
- Irrigation planning.
- Soil testing integration.
- Smart sensor integration.
- Maintenance reminders and calendar sync.

The current architecture keeps these modules separate from the core optimizer so they can be added without refactoring the planning engine or garden data model.
