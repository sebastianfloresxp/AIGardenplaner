import Stripe from "stripe";

const secretKey = process.env.STRIPE_SECRET_KEY;
const monthlyPriceCents = Number(process.env.PREMIUM_PRICE_CENTS ?? 1200);
const currency = process.env.PREMIUM_PRICE_CURRENCY ?? "usd";

if (!secretKey) {
  console.error("Missing STRIPE_SECRET_KEY.");
  process.exit(1);
}

if (!Number.isInteger(monthlyPriceCents) || monthlyPriceCents < 50) {
  console.error("PREMIUM_PRICE_CENTS must be an integer of at least 50.");
  process.exit(1);
}

const stripe = new Stripe(secretKey);

const product = await stripe.products.create({
  name: "GardenPlanner Premium",
  description: "Unlimited gardens, full plant database, advanced optimization, climate intelligence, and PDF reports."
});

const price = await stripe.prices.create({
  product: product.id,
  unit_amount: monthlyPriceCents,
  currency,
  recurring: { interval: "month" },
  nickname: "GardenPlanner Premium Monthly"
});

console.log(JSON.stringify({ productId: product.id, priceId: price.id, monthlyPriceCents, currency }, null, 2));
