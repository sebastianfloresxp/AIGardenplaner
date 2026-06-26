import "./loadEnv.js";
import bcrypt from "bcryptjs";
import cors from "cors";
import express, { type NextFunction, type Request, type Response } from "express";
import jwt from "jsonwebtoken";
import PDFDocument from "pdfkit";
import Stripe from "stripe";
import { z } from "zod";
import { generateGardenPlan, lookupClimate, plantDatabaseStats } from "@gardenplanner/engine";
import { plantsForTier, type GardenInput, type GardenPlan, type PlanTier } from "@gardenplanner/shared";
import { HttpError } from "./errors.js";
import { createStore, type SubscriptionStatus, type User } from "./store.js";

const env = {
  port: Number(process.env.PORT ?? 8080),
  nodeEnv: process.env.NODE_ENV ?? "development",
  jwtSecret: process.env.JWT_SECRET ?? "dev-secret-change-me",
  webOrigin: process.env.WEB_ORIGIN ?? "http://localhost:5173",
  databaseUrl: process.env.DATABASE_URL,
  stripeSecretKey: process.env.STRIPE_SECRET_KEY,
  stripeWebhookSecret: process.env.STRIPE_WEBHOOK_SECRET,
  stripePriceId: process.env.STRIPE_PRICE_ID,
  billingSuccessUrl: process.env.BILLING_SUCCESS_URL ?? `${process.env.WEB_ORIGIN ?? "http://localhost:5173"}/?billing=success`,
  billingCancelUrl: process.env.BILLING_CANCEL_URL ?? `${process.env.WEB_ORIGIN ?? "http://localhost:5173"}/?billing=cancel`,
  billingReturnUrl: process.env.BILLING_RETURN_URL ?? (process.env.WEB_ORIGIN ?? "http://localhost:5173")
};

const { store, kind: storeKind } = createStore(env.databaseUrl);
const stripe = env.stripeSecretKey ? new Stripe(env.stripeSecretKey) : undefined;
const app = express();

app.use(cors({ origin: env.webOrigin, credentials: true }));

app.post(
  "/api/webhooks/stripe",
  express.raw({ type: "application/json" }),
  asyncHandler(async (req, res) => {
    if (!stripe || !env.stripeWebhookSecret) {
      throw new HttpError(501, "Stripe webhooks are not configured. Set STRIPE_SECRET_KEY and STRIPE_WEBHOOK_SECRET.");
    }
    const signature = req.headers["stripe-signature"];
    if (!signature || Array.isArray(signature)) throw new HttpError(400, "Missing Stripe webhook signature.");

    let event: Stripe.Event;
    try {
      event = stripe.webhooks.constructEvent(req.body, signature, env.stripeWebhookSecret);
    } catch {
      throw new HttpError(400, "Invalid Stripe webhook signature.");
    }

    await handleStripeEvent(event);
    res.json({ received: true });
  })
);

app.use(express.json({ limit: "15mb" }));

const authSchema = z.object({
  email: z.string().email(),
  password: z.string().min(8),
  name: z.string().min(1).max(80).optional()
});

const planTierSchema = z.object({ tier: z.enum(["free", "premium"]) });

app.get("/health", (_req, res) => {
  res.json({
    status: "ok",
    plantDatabase: plantDatabaseStats,
    store: storeKind,
    billingConfigured: Boolean(stripe && env.stripePriceId),
    timestamp: new Date().toISOString()
  });
});

app.post(
  "/api/auth/register",
  asyncHandler(async (req, res) => {
    const parsed = authSchema.parse(req.body);
    const passwordHash = await bcrypt.hash(parsed.password, 12);
    const user = await store.createUser(parsed.email, parsed.name ?? parsed.email.split("@")[0], passwordHash);
    res.status(201).json({ data: publicSession(user) });
  })
);

app.post(
  "/api/auth/login",
  asyncHandler(async (req, res) => {
    const parsed = authSchema.omit({ name: true }).parse(req.body);
    const user = await store.findUserByEmail(parsed.email);
    if (!user || !(await bcrypt.compare(parsed.password, user.passwordHash))) {
      throw new HttpError(401, "Invalid email or password.");
    }
    res.json({ data: publicSession(user) });
  })
);

app.post(
  "/api/auth/password-reset",
  asyncHandler(async (req, res) => {
    const parsed = z.object({ email: z.string().email() }).parse(req.body);
    const user = await store.findUserByEmail(parsed.email);
    res.json({
      data: {
        accepted: true,
        message: user
          ? "Password reset workflow accepted. Wire this to the email provider in production."
          : "Password reset workflow accepted."
      }
    });
  })
);

app.get(
  "/api/subscription",
  requireAuth,
  asyncHandler(async (req, res) => {
    res.json({
      data: {
        tier: req.user.tier,
        premiumEnabled: req.user.tier === "premium",
        billingConfigured: Boolean(stripe && env.stripePriceId)
      }
    });
  })
);

app.post(
  "/api/billing/checkout",
  requireAuth,
  asyncHandler(async (req, res) => {
    ensureStripeBilling();
    const customerId = await store.getStripeCustomerId(req.user.id);
    const checkoutSession = await stripe!.checkout.sessions.create({
      mode: "subscription",
      customer: customerId,
      customer_email: customerId ? undefined : req.user.email,
      line_items: [{ price: env.stripePriceId!, quantity: 1 }],
      success_url: withCheckoutSessionParam(env.billingSuccessUrl),
      cancel_url: env.billingCancelUrl,
      client_reference_id: req.user.id,
      metadata: { userId: req.user.id },
      subscription_data: { metadata: { userId: req.user.id } }
    });

    const checkoutCustomerId = stripeId(checkoutSession.customer);
    if (checkoutCustomerId) await store.recordStripeCustomer(req.user.id, checkoutCustomerId);
    res.json({ data: { url: checkoutSession.url, sessionId: checkoutSession.id } });
  })
);

app.get(
  "/api/billing/checkout-session/:sessionId",
  requireAuth,
  asyncHandler(async (req, res) => {
    ensureStripeBilling();
    const checkoutSession = await stripe!.checkout.sessions.retrieve(req.params.sessionId, {
      expand: ["subscription"]
    });
    const userId = checkoutSession.metadata?.userId ?? checkoutSession.client_reference_id;
    if (userId !== req.user.id) throw new HttpError(403, "That checkout session does not belong to this account.");
    const user = await applyCheckoutSession(checkoutSession, req.user.id);
    res.json({
      data: {
        tier: user?.tier ?? req.user.tier,
        premiumEnabled: (user?.tier ?? req.user.tier) === "premium"
      }
    });
  })
);

app.post(
  "/api/billing/portal",
  requireAuth,
  asyncHandler(async (req, res) => {
    ensureStripeBilling();
    const customerId = await store.getStripeCustomerId(req.user.id);
    if (!customerId) throw new HttpError(400, "No Stripe customer is attached to this account yet.");
    const portalSession = await stripe!.billingPortal.sessions.create({
      customer: customerId,
      return_url: env.billingReturnUrl
    });
    res.json({ data: { url: portalSession.url } });
  })
);

app.post(
  "/api/subscription/simulate",
  requireAuth,
  asyncHandler(async (req, res) => {
    if (env.nodeEnv === "production") throw new HttpError(403, "Subscription simulation is disabled in production.");
    const parsed = planTierSchema.parse(req.body);
    const user = await store.updateTier(req.user.id, parsed.tier);
    res.json({
      data: {
        tier: user.tier,
        message: "Development subscription state updated. Production upgrades use Stripe Checkout and webhooks."
      }
    });
  })
);

app.get("/api/plants", (req, res) => {
  const tier = req.query.tier === "premium" ? "premium" : "free";
  res.json({ data: plantsForTier(tier) });
});

app.get("/api/climate", (req, res) => {
  const location = String(req.query.location ?? "");
  res.json({ data: lookupClimate(location) });
});

app.get(
  "/api/gardens",
  requireAuth,
  asyncHandler(async (req, res) => {
    const gardens = await store.listGardens(req.user.id);
    res.json({ data: gardens.map(({ input, ...garden }) => ({ ...garden, featureCount: input.features.length })) });
  })
);

app.post(
  "/api/gardens",
  requireAuth,
  asyncHandler(async (req, res) => {
    const input = req.body as GardenInput;
    const plan = generateGardenPlan({ ...input, preferences: { ...input.preferences, tier: req.user.tier } });
    const garden = await store.saveGarden(req.user.id, input, plan);
    res.status(201).json({ data: garden });
  })
);

app.post(
  "/api/plans/generate",
  asyncHandler(async (req, res) => {
    const input = req.body as GardenInput;
    const plan = generateGardenPlan(input);
    res.json({ data: plan });
  })
);

app.post(
  "/api/reports/design",
  requireAuth,
  asyncHandler(async (req, res) => {
    if (req.user.tier !== "premium") throw new HttpError(402, "Professional PDF reports are available on Premium.");
    const plan = req.body.plan as GardenPlan;
    if (!plan?.placements?.length) throw new HttpError(400, "A generated plan is required.");
    res.setHeader("Content-Type", "application/pdf");
    res.setHeader("Content-Disposition", `attachment; filename="${plan.gardenName.replace(/[^a-z0-9]/gi, "-")}-design-report.pdf"`);
    const doc = new PDFDocument({ margin: 46, size: "LETTER" });
    doc.pipe(res);
    renderDesignReport(doc, plan);
    doc.end();
  })
);

app.post(
  "/api/reports/calendar",
  requireAuth,
  asyncHandler(async (req, res) => {
    if (req.user.tier !== "premium") throw new HttpError(402, "Calendar PDF reports are available on Premium.");
    const plan = req.body.plan as GardenPlan;
    res.setHeader("Content-Type", "application/pdf");
    res.setHeader("Content-Disposition", `attachment; filename="${plan.gardenName.replace(/[^a-z0-9]/gi, "-")}-calendar-report.pdf"`);
    const doc = new PDFDocument({ margin: 46, size: "LETTER" });
    doc.pipe(res);
    renderCalendarReport(doc, plan);
    doc.end();
  })
);

app.use((err: Error, _req: Request, res: Response, _next: NextFunction) => {
  if (err instanceof z.ZodError) {
    res.status(400).json({ error: { message: "Validation failed.", details: err.flatten() } });
    return;
  }
  if (err instanceof HttpError) {
    res.status(err.status).json({ error: { message: err.message } });
    return;
  }
  console.error(err);
  res.status(500).json({ error: { message: "Unexpected server error." } });
});

app.listen(env.port, () => {
  console.log(`GardenPlanner API listening on http://localhost:${env.port} using ${storeKind} store`);
});

function publicSession(user: User) {
  return {
    token: jwt.sign({ sub: user.id }, env.jwtSecret, { expiresIn: "7d" }),
    user: {
      id: user.id,
      email: user.email,
      name: user.name,
      tier: user.tier
    }
  };
}

async function requireAuth(req: Request, _res: Response, next: NextFunction) {
  try {
    const header = req.headers.authorization;
    if (!header?.startsWith("Bearer ")) throw new HttpError(401, "Authentication required.");
    const token = header.slice("Bearer ".length);
    const payload = jwt.verify(token, env.jwtSecret) as { sub: string };
    const user = await store.findUserById(payload.sub);
    if (!user) throw new HttpError(401, "Authentication required.");
    req.user = user;
    next();
  } catch (error) {
    next(error instanceof Error ? error : new HttpError(401, "Authentication required."));
  }
}

async function handleStripeEvent(event: Stripe.Event): Promise<void> {
  if (event.type === "checkout.session.completed") {
    const checkoutSession = event.data.object as Stripe.Checkout.Session;
    await applyCheckoutSession(checkoutSession, checkoutSession.metadata?.userId ?? checkoutSession.client_reference_id ?? undefined);
    return;
  }

  if (
    event.type === "customer.subscription.created" ||
    event.type === "customer.subscription.updated" ||
    event.type === "customer.subscription.deleted"
  ) {
    const subscription = event.data.object as Stripe.Subscription;
    const customerId = stripeId(subscription.customer);
    if (!customerId) return;
    const userId = subscription.metadata?.userId ?? (await store.findUserIdByStripeCustomerId(customerId));
    const period = subscriptionPeriod(subscription);
    await store.upsertSubscription({
      userId,
      providerCustomerId: customerId,
      providerSubscriptionId: subscription.id,
      status: normalizeSubscriptionStatus(subscription.status),
      tier: "premium",
      currentPeriodStart: period.currentPeriodStart,
      currentPeriodEnd: period.currentPeriodEnd,
      cancelAtPeriodEnd: subscription.cancel_at_period_end
    });
  }
}

function normalizeSubscriptionStatus(status: Stripe.Subscription.Status): SubscriptionStatus {
  if (status === "active" || status === "trialing" || status === "past_due" || status === "canceled" || status === "incomplete") {
    return status;
  }
  if (status === "unpaid" || status === "paused") return "canceled";
  return "incomplete";
}

function ensureStripeBilling(): void {
  if (!stripe || !env.stripePriceId) {
    throw new HttpError(501, "Stripe billing is not configured yet. Set STRIPE_SECRET_KEY and STRIPE_PRICE_ID.");
  }
}

async function applyCheckoutSession(checkoutSession: Stripe.Checkout.Session, userId?: string): Promise<User | undefined> {
  const customerId = stripeId(checkoutSession.customer);
  if (userId && customerId) await store.recordStripeCustomer(userId, customerId);
  if (!customerId) return undefined;

  const subscriptionId = stripeId(checkoutSession.subscription);
  if (!subscriptionId) return undefined;

  const subscription =
    typeof checkoutSession.subscription === "object" && checkoutSession.subscription
      ? checkoutSession.subscription
      : await stripe!.subscriptions.retrieve(subscriptionId);
  const period = subscriptionPeriod(subscription);

  return store.upsertSubscription({
    userId,
    providerCustomerId: customerId,
    providerSubscriptionId: subscription.id,
    status: normalizeSubscriptionStatus(subscription.status),
    tier: "premium",
    currentPeriodStart: period.currentPeriodStart,
    currentPeriodEnd: period.currentPeriodEnd,
    cancelAtPeriodEnd: subscription.cancel_at_period_end
  });
}

function withCheckoutSessionParam(url: string): string {
  if (url.includes("{CHECKOUT_SESSION_ID}") || url.includes("session_id=")) return url;
  const separator = url.includes("?") ? "&" : "?";
  return `${url}${separator}session_id={CHECKOUT_SESSION_ID}`;
}

function stripeId(value: unknown): string | undefined {
  if (typeof value === "string") return value;
  if (value && typeof value === "object" && "id" in value && typeof (value as { id?: unknown }).id === "string") {
    return (value as { id: string }).id;
  }
  return undefined;
}

function stripeTimestampToIso(value?: number): string | undefined {
  return value ? new Date(value * 1000).toISOString() : undefined;
}

function subscriptionPeriod(subscription: Stripe.Subscription): { currentPeriodStart?: string; currentPeriodEnd?: string } {
  const periodSource = subscription as unknown as {
    current_period_start?: number;
    current_period_end?: number;
    items?: { data?: Array<{ current_period_start?: number; current_period_end?: number }> };
  };
  const firstItem = periodSource.items?.data?.[0];
  return {
    currentPeriodStart: stripeTimestampToIso(periodSource.current_period_start ?? firstItem?.current_period_start),
    currentPeriodEnd: stripeTimestampToIso(periodSource.current_period_end ?? firstItem?.current_period_end)
  };
}

function asyncHandler(handler: (req: Request, res: Response, next: NextFunction) => Promise<void> | void) {
  return (req: Request, res: Response, next: NextFunction) => Promise.resolve(handler(req, res, next)).catch(next);
}

function renderDesignReport(doc: PDFKit.PDFDocument, plan: GardenPlan): void {
  doc.fontSize(24).fillColor("#173f35").text("GardenPlanner Design Report");
  doc.moveDown(0.25).fontSize(12).fillColor("#52635c").text(plan.gardenName);
  doc.moveDown();
  doc.fontSize(14).fillColor("#173f35").text("Climate");
  doc.fontSize(10).fillColor("#1f2d28").text(`USDA Zone ${plan.climate.zone} | Last frost ${plan.climate.lastFrost} | First frost ${plan.climate.firstFrost} | Growing season ${plan.climate.growingSeasonDays} days`);
  doc.moveDown();
  doc.fontSize(14).fillColor("#173f35").text("Optimization Summary");
  plan.explanations.forEach((line) => doc.fontSize(10).fillColor("#1f2d28").text(`- ${line}`));
  doc.moveDown();
  doc.fontSize(14).fillColor("#173f35").text("Plant List");
  plan.selectedPlants.slice(0, 60).forEach((plant) => {
    doc.fontSize(9).fillColor("#1f2d28").text(`${plant.name} (${plant.scientificName}) - ${plant.category}, ${plant.sunRequirements.join("/")}, zones ${plant.hardinessZones.join("-")}`);
  });
  doc.moveDown();
  doc.fontSize(14).fillColor("#173f35").text("Placement Rationale");
  plan.placements.slice(0, 40).forEach((placement) => {
    doc.fontSize(9).fillColor("#1f2d28").text(`${placement.plantName} at ${placement.x}, ${placement.y}: ${placement.rationale[0] ?? "Optimized for garden goals."}`);
  });
}

function renderCalendarReport(doc: PDFKit.PDFDocument, plan: GardenPlan): void {
  doc.fontSize(24).fillColor("#173f35").text("GardenPlanner Planting Calendar");
  doc.moveDown(0.25).fontSize(12).fillColor("#52635c").text(plan.gardenName);
  doc.moveDown();
  plan.calendar.slice(0, 70).forEach((item) => {
    doc.fontSize(11).fillColor("#173f35").text(item.plantName);
    doc.fontSize(9).fillColor("#1f2d28").text(`Start: ${item.seedStartDate ?? "n/a"} | Sow: ${item.outdoorSowDate ?? "n/a"} | Transplant: ${item.transplantDate ?? "n/a"} | Harvest: ${item.harvestStart ?? "n/a"}-${item.harvestEnd ?? "n/a"}`);
    doc.fontSize(8).fillColor("#52635c").text(item.notes);
    doc.moveDown(0.4);
  });
}

declare global {
  namespace Express {
    interface Request {
      user: User;
    }
  }
}
