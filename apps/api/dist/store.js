import pg from "pg";
import { HttpError } from "./errors.js";
const { Pool } = pg;
export function createStore(databaseUrl) {
    if (databaseUrl) {
        return { store: new PostgresStore(databaseUrl), kind: "postgres" };
    }
    return { store: new MemoryStore(), kind: "memory" };
}
export class MemoryStore {
    users = new Map();
    gardens = new Map();
    subscriptions = new Map();
    pendingCustomers = new Map();
    async createUser(email, name, passwordHash) {
        const existing = await this.findUserByEmail(email);
        if (existing)
            throw new HttpError(409, "An account already exists for that email.");
        const now = new Date().toISOString();
        const user = {
            id: crypto.randomUUID(),
            email: email.toLowerCase(),
            name,
            passwordHash,
            tier: "free",
            createdAt: now
        };
        this.users.set(user.id, user);
        return user;
    }
    async findUserByEmail(email) {
        return Array.from(this.users.values()).find((user) => user.email.toLowerCase() === email.toLowerCase());
    }
    async findUserById(id) {
        return this.users.get(id);
    }
    async updateTier(userId, tier) {
        const user = this.users.get(userId);
        if (!user)
            throw new HttpError(404, "User not found.");
        const updated = { ...user, tier };
        this.users.set(userId, updated);
        return updated;
    }
    async listGardens(userId) {
        return Array.from(this.gardens.values()).filter((garden) => garden.userId === userId);
    }
    async saveGarden(userId, input, plan) {
        const user = await this.findUserById(userId);
        if (!user)
            throw new HttpError(404, "User not found.");
        const activeGardens = await this.listGardens(userId);
        if (user.tier === "free" && activeGardens.some((garden) => garden.active)) {
            throw new HttpError(402, "Free accounts can keep one active garden. Upgrade to Premium for unlimited gardens.");
        }
        const now = new Date().toISOString();
        const garden = {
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
    async getStripeCustomerId(userId) {
        const subscription = Array.from(this.subscriptions.values()).find((item) => item.userId === userId);
        return subscription?.providerCustomerId ?? this.pendingCustomers.get(userId);
    }
    async recordStripeCustomer(userId, providerCustomerId) {
        this.pendingCustomers.set(userId, providerCustomerId);
    }
    async findUserIdByStripeCustomerId(providerCustomerId) {
        const subscription = Array.from(this.subscriptions.values()).find((item) => item.providerCustomerId === providerCustomerId);
        if (subscription)
            return subscription.userId;
        return Array.from(this.pendingCustomers.entries()).find(([, customerId]) => customerId === providerCustomerId)?.[0];
    }
    async upsertSubscription(update) {
        const userId = update.userId ?? (await this.findUserIdByStripeCustomerId(update.providerCustomerId));
        if (!userId)
            return undefined;
        this.subscriptions.set(update.providerSubscriptionId, { ...update, userId });
        this.pendingCustomers.set(userId, update.providerCustomerId);
        return this.updateTier(userId, entitlementTier(update.status));
    }
}
export class PostgresStore {
    pool;
    constructor(databaseUrl) {
        this.pool = new Pool({
            connectionString: databaseUrl,
            ssl: process.env.PGSSLMODE === "require" ? { rejectUnauthorized: false } : undefined
        });
    }
    async createUser(email, name, passwordHash) {
        try {
            const result = await this.pool.query(`INSERT INTO users (email, name, password_hash)
         VALUES ($1, $2, $3)
         RETURNING *`, [email.toLowerCase(), name, passwordHash]);
            return toUser(result.rows[0]);
        }
        catch (error) {
            if (isPgUniqueViolation(error))
                throw new HttpError(409, "An account already exists for that email.");
            throw error;
        }
    }
    async findUserByEmail(email) {
        const result = await this.pool.query(`SELECT * FROM users WHERE lower(email) = lower($1) LIMIT 1`, [email]);
        return result.rows[0] ? toUser(result.rows[0]) : undefined;
    }
    async findUserById(id) {
        const result = await this.pool.query(`SELECT * FROM users WHERE id = $1 LIMIT 1`, [id]);
        return result.rows[0] ? toUser(result.rows[0]) : undefined;
    }
    async updateTier(userId, tier) {
        const result = await this.pool.query(`UPDATE users
       SET tier = $2, updated_at = now()
       WHERE id = $1
       RETURNING *`, [userId, tier]);
        if (!result.rows[0])
            throw new HttpError(404, "User not found.");
        return toUser(result.rows[0]);
    }
    async listGardens(userId) {
        const result = await this.pool.query(`SELECT * FROM gardens WHERE user_id = $1 ORDER BY updated_at DESC`, [userId]);
        return this.hydrateGardens(this.pool, result.rows);
    }
    async saveGarden(userId, input, plan) {
        const client = await this.pool.connect();
        try {
            await client.query("BEGIN");
            const userResult = await client.query(`SELECT * FROM users WHERE id = $1 FOR UPDATE`, [userId]);
            const user = userResult.rows[0] ? toUser(userResult.rows[0]) : undefined;
            if (!user)
                throw new HttpError(404, "User not found.");
            const activeResult = await client.query(`SELECT count(*)::int AS count FROM gardens WHERE user_id = $1 AND active = true`, [userId]);
            if (user.tier === "free" && Number(activeResult.rows[0]?.count ?? 0) > 0) {
                throw new HttpError(402, "Free accounts can keep one active garden. Upgrade to Premium for unlimited gardens.");
            }
            const gardenResult = await client.query(`INSERT INTO gardens (user_id, name, location, width_meters, height_meters, climate, preferences)
         VALUES ($1, $2, $3, $4, $5, $6, $7)
         RETURNING *`, [
                userId,
                input.name,
                input.location,
                input.widthMeters,
                input.heightMeters,
                JSON.stringify(input.climate),
                JSON.stringify(input.preferences)
            ]);
            const gardenRow = gardenResult.rows[0];
            for (const feature of input.features) {
                await client.query(`INSERT INTO property_features (garden_id, feature_key, feature_type, label, shape, points, radius, height_cm, existing_plant_ids)
           VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)`, [
                    gardenRow.id,
                    feature.id,
                    feature.type,
                    feature.label,
                    feature.shape,
                    JSON.stringify(feature.points),
                    feature.radius ?? null,
                    feature.heightCm ?? null,
                    feature.existingPlantIds ?? []
                ]);
            }
            if (plan) {
                const planResult = await client.query(`INSERT INTO generated_plans (garden_id, engine_version, score, explanations, plan)
           VALUES ($1, $2, $3, $4, $5)
           RETURNING id`, [gardenRow.id, "gardenplanner-engine-v0.1", JSON.stringify(plan.score), JSON.stringify(plan.explanations), JSON.stringify(plan)]);
                const planId = planResult.rows[0].id;
                for (const placement of plan.placements) {
                    await client.query(`INSERT INTO plant_placements (plan_id, plant_id, bed_id, quantity, x, y, score, rationale)
             VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`, [
                        planId,
                        placement.plantId,
                        placement.bedId,
                        placement.quantity,
                        placement.x,
                        placement.y,
                        placement.score,
                        JSON.stringify(placement.rationale)
                    ]);
                }
                for (const item of plan.calendar) {
                    await client.query(`INSERT INTO planting_calendar_items (
               plan_id, plant_id, seed_start_date, indoor_sow_date, outdoor_sow_date,
               transplant_date, harvest_start, harvest_end, bloom_start, bloom_end, notes
             )
             VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)`, [
                        planId,
                        item.plantId,
                        item.seedStartDate ?? null,
                        item.indoorSowDate ?? null,
                        item.outdoorSowDate ?? null,
                        item.transplantDate ?? null,
                        item.harvestStart ?? null,
                        item.harvestEnd ?? null,
                        item.bloomStart ?? null,
                        item.bloomEnd ?? null,
                        item.notes
                    ]);
                }
            }
            const [garden] = await this.hydrateGardens(client, [gardenRow]);
            await client.query("COMMIT");
            return garden;
        }
        catch (error) {
            await client.query("ROLLBACK");
            throw error;
        }
        finally {
            client.release();
        }
    }
    async getStripeCustomerId(userId) {
        const result = await this.pool.query(`SELECT provider_customer_id
       FROM subscriptions
       WHERE user_id = $1 AND provider_customer_id IS NOT NULL
       ORDER BY updated_at DESC
       LIMIT 1`, [userId]);
        return result.rows[0]?.provider_customer_id;
    }
    async recordStripeCustomer(userId, providerCustomerId) {
        await this.pool.query(`INSERT INTO subscriptions (user_id, tier, status, provider_customer_id)
       SELECT $1, 'premium', 'incomplete', $2
       WHERE NOT EXISTS (
         SELECT 1
         FROM subscriptions
         WHERE user_id = $1
           AND provider_customer_id = $2
           AND provider_subscription_id IS NULL
       )`, [userId, providerCustomerId]);
    }
    async findUserIdByStripeCustomerId(providerCustomerId) {
        const result = await this.pool.query(`SELECT user_id
       FROM subscriptions
       WHERE provider_customer_id = $1
       ORDER BY updated_at DESC
       LIMIT 1`, [providerCustomerId]);
        return result.rows[0]?.user_id;
    }
    async upsertSubscription(update) {
        const userId = update.userId ?? (await this.findUserIdByStripeCustomerId(update.providerCustomerId));
        if (!userId)
            return undefined;
        await this.pool.query(`INSERT INTO subscriptions (
         user_id, tier, status, provider_customer_id, provider_subscription_id,
         current_period_start, current_period_end, cancel_at_period_end
       )
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
       ON CONFLICT (provider_subscription_id)
       DO UPDATE SET
         tier = EXCLUDED.tier,
         status = EXCLUDED.status,
         provider_customer_id = EXCLUDED.provider_customer_id,
         current_period_start = EXCLUDED.current_period_start,
         current_period_end = EXCLUDED.current_period_end,
         cancel_at_period_end = EXCLUDED.cancel_at_period_end,
         updated_at = now()`, [
            userId,
            update.tier,
            update.status,
            update.providerCustomerId,
            update.providerSubscriptionId,
            update.currentPeriodStart ?? null,
            update.currentPeriodEnd ?? null,
            update.cancelAtPeriodEnd ?? false
        ]);
        return this.updateTier(userId, entitlementTier(update.status));
    }
    async hydrateGardens(client, gardenRows) {
        if (gardenRows.length === 0)
            return [];
        const gardenIds = gardenRows.map((row) => row.id);
        const featureResult = await client.query(`SELECT *
       FROM property_features
       WHERE garden_id = ANY($1::uuid[])
       ORDER BY created_at ASC`, [gardenIds]);
        const planResult = await client.query(`SELECT DISTINCT ON (garden_id) garden_id, plan
       FROM generated_plans
       WHERE garden_id = ANY($1::uuid[])
       ORDER BY garden_id, created_at DESC`, [gardenIds]);
        const featuresByGarden = groupBy(featureResult.rows, (row) => String(row.garden_id));
        const plansByGarden = new Map(planResult.rows.map((row) => [String(row.garden_id), parseJson(row.plan)]));
        return gardenRows.map((row) => {
            const features = (featuresByGarden.get(String(row.id)) ?? []).map(toFeature);
            return toStoredGarden(row, features, plansByGarden.get(String(row.id)));
        });
    }
}
function toUser(row) {
    return {
        id: String(row.id),
        email: String(row.email),
        name: String(row.name),
        passwordHash: String(row.password_hash),
        tier: row.tier,
        createdAt: toIso(row.created_at)
    };
}
function toFeature(row) {
    return {
        id: String(row.feature_key),
        type: row.feature_type,
        label: String(row.label),
        shape: row.shape,
        points: parseJson(row.points),
        radius: row.radius === null || row.radius === undefined ? undefined : Number(row.radius),
        heightCm: row.height_cm === null || row.height_cm === undefined ? undefined : Number(row.height_cm),
        existingPlantIds: row.existing_plant_ids ?? []
    };
}
function toStoredGarden(row, features, plan) {
    const input = {
        name: String(row.name),
        location: String(row.location),
        widthMeters: Number(row.width_meters),
        heightMeters: Number(row.height_meters),
        climate: parseJson(row.climate),
        preferences: parseJson(row.preferences),
        features
    };
    return {
        id: String(row.id),
        userId: String(row.user_id),
        name: String(row.name),
        input,
        plan,
        active: Boolean(row.active),
        createdAt: toIso(row.created_at),
        updatedAt: toIso(row.updated_at)
    };
}
function entitlementTier(status) {
    return status === "active" || status === "trialing" ? "premium" : "free";
}
function parseJson(value) {
    return typeof value === "string" ? JSON.parse(value) : value;
}
function groupBy(items, keyFn) {
    const map = new Map();
    for (const item of items) {
        const key = keyFn(item);
        map.set(key, [...(map.get(key) ?? []), item]);
    }
    return map;
}
function toIso(value) {
    if (value instanceof Date)
        return value.toISOString();
    return new Date(String(value)).toISOString();
}
function isPgUniqueViolation(error) {
    return Boolean(error && typeof error === "object" && "code" in error && error.code === "23505");
}
//# sourceMappingURL=store.js.map