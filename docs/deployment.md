# GardenPlanner Deployment

GitHub Pages is not required for GardenPlanner. GitHub Pages can host static files only; it cannot run the Express API, Stripe webhooks, authentication, PDF generation, or Postgres. Use Render, Railway, Fly, or a similar host for the API.

## Render Blueprint

This repo includes `render.yaml`, which creates:

- `gardenplanner-api` - Node/Express API
- `gardenplanner-web` - static React/Vite frontend
- `gardenplanner-db` - managed Postgres database

The blueprint uses Render's free plans for first deployment testing. Do not use the free database for production customer data because Render free Postgres databases expire. Upgrade the API service and Postgres database before a real public launch.

In Render:

1. Open **Blueprints**.
2. Select your GitHub repo.
3. Render will read `render.yaml`.
4. Fill the secret env vars when prompted:

```bash
STRIPE_SECRET_KEY=sk_test_or_live...
STRIPE_PRICE_ID=price_...
STRIPE_WEBHOOK_SECRET=temporary-placeholder
```

After the first deploy, open the API service URL. It should look like:

```txt
https://gardenplanner-api.onrender.com
```

Check:

```txt
https://gardenplanner-api.onrender.com/health
```

You should see `"store":"postgres"`.

## Stripe Webhook

After the API is public, create a Stripe webhook endpoint:

```txt
https://gardenplanner-api.onrender.com/api/webhooks/stripe
```

Send these events:

```txt
checkout.session.completed
customer.subscription.created
customer.subscription.updated
customer.subscription.deleted
```

Copy the `whsec_...` signing secret from Stripe and replace `STRIPE_WEBHOOK_SECRET` in the Render API service.

## If Render Renames URLs

The blueprint assumes:

```txt
https://gardenplanner-api.onrender.com
https://gardenplanner-web.onrender.com
```

If Render gives different URLs, update:

API service:

```bash
WEB_ORIGIN=https://your-web-url.onrender.com
BILLING_SUCCESS_URL=https://your-web-url.onrender.com/?billing=success
BILLING_CANCEL_URL=https://your-web-url.onrender.com/?billing=cancel
BILLING_RETURN_URL=https://your-web-url.onrender.com
```

Web service:

```bash
VITE_API_URL=https://your-api-url.onrender.com
```

Then redeploy both services.

## Custom Domain

When you buy a domain, point it to the frontend service first, for example:

```txt
https://gardenplanner.com
```

Then update the API env vars to use that domain for `WEB_ORIGIN` and billing return URLs.
