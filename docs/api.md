# GardenPlanner API Specification

Base URL: `http://localhost:8080`

Responses are JSON unless the endpoint returns a PDF.

## Health

`GET /health`

Returns service status and plant database counts.

## Auth

`POST /api/auth/register`

Request:

```json
{
  "name": "Ada",
  "email": "ada@example.com",
  "password": "at-least-8-chars"
}
```

Response:

```json
{
  "data": {
    "token": "jwt",
    "user": {
      "id": "uuid",
      "email": "ada@example.com",
      "name": "Ada",
      "tier": "free"
    }
  }
}
```

`POST /api/auth/login`

Request:

```json
{
  "email": "ada@example.com",
  "password": "at-least-8-chars"
}
```

`POST /api/auth/password-reset`

Request:

```json
{
  "email": "ada@example.com"
}
```

## Subscription

Authenticated endpoints require:

```http
Authorization: Bearer <token>
```

`GET /api/subscription`

Returns the current tier and whether billing is configured.

`POST /api/billing/checkout`

Authenticated. Creates a Stripe Checkout subscription session for Premium.

Response:

```json
{
  "data": {
    "url": "https://checkout.stripe.com/...",
    "sessionId": "cs_test_..."
  }
}
```
`GET /api/billing/checkout-session/:sessionId`

Authenticated. Verifies a completed Checkout session against Stripe and updates the user's Premium entitlement. This lets local and deployed success redirects confirm billing even before the asynchronous webhook arrives.

`POST /api/billing/portal`

Authenticated. Creates a Stripe Billing Portal session for an account with a Stripe customer.

`POST /api/webhooks/stripe`

Stripe webhook endpoint. Configure this URL in Stripe and send at least:

- `checkout.session.completed`
- `customer.subscription.created`
- `customer.subscription.updated`
- `customer.subscription.deleted`

`POST /api/subscription/simulate`

Development-only tier change endpoint. Disabled when `NODE_ENV=production`.

```json
{
  "tier": "premium"
}
```

Production entitlements are confirmed by Stripe webhooks.

## Plants

`GET /api/plants?tier=free`

`GET /api/plants?tier=premium`

Returns the tier-filtered plant catalog.

## Climate

`GET /api/climate?location=Philadelphia%2C%20PA`

Returns:

- USDA zone
- Frost dates
- Growing season length
- Monthly average temperatures
- Rainfall
- Sunlight hours
- Heat and drought risk

## Plans

`POST /api/plans/generate`

Request body is a `GardenInput`:

```json
{
  "name": "Backyard plan",
  "location": "Philadelphia, PA",
  "widthMeters": 24,
  "heightMeters": 18,
  "features": [],
  "preferences": {
    "tier": "free",
    "goals": ["vegetables", "pollinator-support"],
    "soil": {
      "ph": 6.6,
      "organicMatter": 4.2,
      "drainage": "well-drained",
      "texture": "loam",
      "nitrogen": "medium",
      "phosphorus": "medium",
      "potassium": "medium"
    },
    "maintenance": "moderate",
    "weights": {
      "yield": 8,
      "beauty": 5,
      "biodiversity": 6,
      "pollinator": 7,
      "costEfficiency": 5,
      "waterEfficiency": 6,
      "easeOfMaintenance": 7
    },
    "compassDegrees": 0
  },
  "climate": {
    "location": "Philadelphia, PA",
    "zone": "7b",
    "zoneNumber": 7,
    "lastFrost": "2026-04-10",
    "firstFrost": "2026-10-30",
    "growingSeasonDays": 203,
    "monthlyAverageTempsC": [1, 3, 7, 13, 18, 23, 26, 25, 21, 14, 8, 3],
    "monthlyRainfallMm": [78, 70, 92, 88, 94, 86, 105, 98, 92, 82, 78, 84],
    "monthlySunlightHours": [145, 158, 198, 225, 258, 282, 292, 266, 225, 190, 150, 135],
    "heatRisk": "medium",
    "droughtRisk": "medium",
    "source": "GardenPlanner regional climate model"
  }
}
```

Response body is a `GardenPlan` with:

- Proposed beds
- Plant placements
- Climate
- Selected plants
- Score breakdown
- Explanations
- Shopping list
- Planting calendar

## Gardens

`GET /api/gardens`

Authenticated. Lists saved gardens.

`POST /api/gardens`

Authenticated. Saves a garden and generated plan. Free users are limited to one active garden.

## Reports

`POST /api/reports/design`

Authenticated Premium endpoint. Request:

```json
{
  "plan": {}
}
```

Returns a PDF.

`POST /api/reports/calendar`

Authenticated Premium endpoint. Request:

```json
{
  "plan": {}
}
```

Returns a PDF.

## Error Format

```json
{
  "error": {
    "message": "Human-readable error"
  }
}
```
