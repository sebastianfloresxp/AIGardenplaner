import "dotenv/config";
import bcrypt from "bcryptjs";
import cors from "cors";
import express, { type NextFunction, type Request, type Response } from "express";
import jwt from "jsonwebtoken";
import PDFDocument from "pdfkit";
import { z } from "zod";
import { generateGardenPlan, lookupClimate, plantDatabaseStats } from "@gardenplanner/engine";
import { plantsForTier, type GardenInput, type GardenPlan, type PlanTier } from "@gardenplanner/shared";

interface User {
  id: string;
  email: string;
  name: string;
  passwordHash: string;
  tier: PlanTier;
  createdAt: string;
}

interface StoredGarden {
  id: string;
  userId: string;
  name: string;
  input: GardenInput;
  plan?: GardenPlan;
  active: boolean;
  createdAt: string;
  updatedAt: string;
}

interface Store {
  createUser(email: string, name: string, passwordHash: string): Promise<User>;
  findUserByEmail(email: string): Promise<User | undefined>;
  findUserById(id: string): Promise<User | undefined>;
  updateTier(userId: string, tier: PlanTier): Promise<User>;
  listGardens(userId: string): Promise<StoredGarden[]>;
  saveGarden(userId: string, input: GardenInput, plan?: GardenPlan): Promise<StoredGarden>;
}

class MemoryStore implements Store {
  private users = new Map<string, User>();
  private gardens = new Map<string, StoredGarden>();

  async createUser(email: string, name: string, passwordHash: string): Promise<User> {
    const existing = await this.findUserByEmail(email);
    if (existing) throw new HttpError(409, "An account already exists for that email.");
    const now = new Date().toISOString();
    const user: User = {
      id: crypto.randomUUID(),
      email,
      name,
      passwordHash,
      tier: "free",
      createdAt: now
    };
    this.users.set(user.id, user);
    return user;
  }

  async findUserByEmail(email: string): Promise<User | undefined> {
    return Array.from(this.users.values()).find((user) => user.email.toLowerCase() === email.toLowerCase());
  }

  async findUserById(id: string): Promise<User | undefined> {
    return this.users.get(id);
  }

  async updateTier(userId: string, tier: PlanTier): Promise<User> {
    const user = this.users.get(userId);
    if (!user) throw new HttpError(404, "User not found.");
    const updated = { ...user, tier };
    this.users.set(userId, updated);
    return updated;
  }

  async listGardens(userId: string): Promise<StoredGarden[]> {
    return Array.from(this.gardens.values()).filter((garden) => garden.userId === userId);
  }

  async saveGarden(userId: string, input: GardenInput, plan?: GardenPlan): Promise<StoredGarden> {
    const user = await this.findUserById(userId);
    if (!user) throw new HttpError(404, "User not found.");
    const activeGardens = await this.listGardens(userId);
    if (user.tier === "free" && activeGardens.some((garden) => garden.active)) {
      throw new HttpError(402, "Free accounts can keep one active garden. Upgrade to Premium for unlimited gardens.");
    }
    const now = new Date().toISOString();
    const garden: StoredGarden = {
      id: crypto.randomUUID(),
      userId,
      name: input.name,
      input,
      plan,
      active: true,
      createdAt: now,
      updatedAt: now
    };
    this.gardens.set(garden.id, garden);
    return garden;
  }
}

class HttpError extends Error {
  constructor(
    public status: number,
    message: string
  ) {
    super(message);
  }
}

const env = {
  port: Number(process.env.PORT ?? 8080),
  jwtSecret: process.env.JWT_SECRET ?? "dev-secret-change-me",
  webOrigin: process.env.WEB_ORIGIN ?? "http://localhost:5173"
};

const store = new MemoryStore();
const app = express();

app.use(cors({ origin: env.webOrigin, credentials: true }));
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
    store: "memory",
    timestamp: new Date().toISOString()
  });
});

app.post("/api/auth/register", asyncHandler(async (req, res) => {
  const parsed = authSchema.parse(req.body);
  const passwordHash = await bcrypt.hash(parsed.password, 12);
  const user = await store.createUser(parsed.email, parsed.name ?? parsed.email.split("@")[0], passwordHash);
  res.status(201).json({ data: publicSession(user) });
}));

app.post("/api/auth/login", asyncHandler(async (req, res) => {
  const parsed = authSchema.omit({ name: true }).parse(req.body);
  const user = await store.findUserByEmail(parsed.email);
  if (!user || !(await bcrypt.compare(parsed.password, user.passwordHash))) {
    throw new HttpError(401, "Invalid email or password.");
  }
  res.json({ data: publicSession(user) });
}));

app.post("/api/auth/password-reset", asyncHandler(async (req, res) => {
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
}));

app.get("/api/subscription", requireAuth, asyncHandler(async (req, res) => {
  res.json({ data: { tier: req.user.tier, premiumEnabled: req.user.tier === "premium" } });
}));

app.post("/api/subscription/simulate", requireAuth, asyncHandler(async (req, res) => {
  const parsed = planTierSchema.parse(req.body);
  const user = await store.updateTier(req.user.id, parsed.tier);
  res.json({
    data: {
      tier: user.tier,
      message: "Subscription state updated. Replace this endpoint with Stripe Checkout and webhooks before launch."
    }
  });
}));

app.get("/api/plants", (req, res) => {
  const tier = req.query.tier === "premium" ? "premium" : "free";
  res.json({ data: plantsForTier(tier) });
});

app.get("/api/climate", (req, res) => {
  const location = String(req.query.location ?? "");
  res.json({ data: lookupClimate(location) });
});

app.get("/api/gardens", requireAuth, asyncHandler(async (req, res) => {
  const gardens = await store.listGardens(req.user.id);
  res.json({ data: gardens.map(({ input, ...garden }) => ({ ...garden, featureCount: input.features.length })) });
}));

app.post("/api/gardens", requireAuth, asyncHandler(async (req, res) => {
  const input = req.body as GardenInput;
  const plan = generateGardenPlan({ ...input, preferences: { ...input.preferences, tier: req.user.tier } });
  const garden = await store.saveGarden(req.user.id, input, plan);
  res.status(201).json({ data: garden });
}));

app.post("/api/plans/generate", asyncHandler(async (req, res) => {
  const input = req.body as GardenInput;
  const plan = generateGardenPlan(input);
  res.json({ data: plan });
}));

app.post("/api/reports/design", requireAuth, asyncHandler(async (req, res) => {
  if (req.user.tier !== "premium") throw new HttpError(402, "Professional PDF reports are available on Premium.");
  const plan = req.body.plan as GardenPlan;
  if (!plan?.placements?.length) throw new HttpError(400, "A generated plan is required.");
  res.setHeader("Content-Type", "application/pdf");
  res.setHeader("Content-Disposition", `attachment; filename="${plan.gardenName.replace(/[^a-z0-9]/gi, "-")}-design-report.pdf"`);
  const doc = new PDFDocument({ margin: 46, size: "LETTER" });
  doc.pipe(res);
  renderDesignReport(doc, plan);
  doc.end();
}));

app.post("/api/reports/calendar", requireAuth, asyncHandler(async (req, res) => {
  if (req.user.tier !== "premium") throw new HttpError(402, "Calendar PDF reports are available on Premium.");
  const plan = req.body.plan as GardenPlan;
  res.setHeader("Content-Type", "application/pdf");
  res.setHeader("Content-Disposition", `attachment; filename="${plan.gardenName.replace(/[^a-z0-9]/gi, "-")}-calendar-report.pdf"`);
  const doc = new PDFDocument({ margin: 46, size: "LETTER" });
  doc.pipe(res);
  renderCalendarReport(doc, plan);
  doc.end();
}));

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
  console.log(`GardenPlanner API listening on http://localhost:${env.port}`);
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
