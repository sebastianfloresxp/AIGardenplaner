import { type GardenInput, type GardenPlan, type PlanTier } from "@gardenplanner/shared";
export type SubscriptionStatus = "trialing" | "active" | "past_due" | "canceled" | "incomplete";
export type StoreKind = "memory" | "postgres";
export interface User {
    id: string;
    email: string;
    name: string;
    passwordHash: string;
    tier: PlanTier;
    createdAt: string;
}
export interface StoredGarden {
    id: string;
    userId: string;
    name: string;
    input: GardenInput;
    plan?: GardenPlan;
    active: boolean;
    createdAt: string;
    updatedAt: string;
}
export interface SubscriptionUpdate {
    userId?: string;
    providerCustomerId: string;
    providerSubscriptionId: string;
    status: SubscriptionStatus;
    tier: PlanTier;
    currentPeriodStart?: string;
    currentPeriodEnd?: string;
    cancelAtPeriodEnd?: boolean;
}
export interface Store {
    createUser(email: string, name: string, passwordHash: string): Promise<User>;
    findUserByEmail(email: string): Promise<User | undefined>;
    findUserById(id: string): Promise<User | undefined>;
    updateTier(userId: string, tier: PlanTier): Promise<User>;
    listGardens(userId: string): Promise<StoredGarden[]>;
    saveGarden(userId: string, input: GardenInput, plan?: GardenPlan): Promise<StoredGarden>;
    getStripeCustomerId(userId: string): Promise<string | undefined>;
    recordStripeCustomer(userId: string, providerCustomerId: string): Promise<void>;
    findUserIdByStripeCustomerId(providerCustomerId: string): Promise<string | undefined>;
    upsertSubscription(update: SubscriptionUpdate): Promise<User | undefined>;
}
export declare function createStore(databaseUrl?: string): {
    store: Store;
    kind: StoreKind;
};
export declare class MemoryStore implements Store {
    private users;
    private gardens;
    private subscriptions;
    private pendingCustomers;
    createUser(email: string, name: string, passwordHash: string): Promise<User>;
    findUserByEmail(email: string): Promise<User | undefined>;
    findUserById(id: string): Promise<User | undefined>;
    updateTier(userId: string, tier: PlanTier): Promise<User>;
    listGardens(userId: string): Promise<StoredGarden[]>;
    saveGarden(userId: string, input: GardenInput, plan?: GardenPlan): Promise<StoredGarden>;
    getStripeCustomerId(userId: string): Promise<string | undefined>;
    recordStripeCustomer(userId: string, providerCustomerId: string): Promise<void>;
    findUserIdByStripeCustomerId(providerCustomerId: string): Promise<string | undefined>;
    upsertSubscription(update: SubscriptionUpdate): Promise<User | undefined>;
}
export declare class PostgresStore implements Store {
    private pool;
    constructor(databaseUrl: string);
    createUser(email: string, name: string, passwordHash: string): Promise<User>;
    findUserByEmail(email: string): Promise<User | undefined>;
    findUserById(id: string): Promise<User | undefined>;
    updateTier(userId: string, tier: PlanTier): Promise<User>;
    listGardens(userId: string): Promise<StoredGarden[]>;
    saveGarden(userId: string, input: GardenInput, plan?: GardenPlan): Promise<StoredGarden>;
    getStripeCustomerId(userId: string): Promise<string | undefined>;
    recordStripeCustomer(userId: string, providerCustomerId: string): Promise<void>;
    findUserIdByStripeCustomerId(providerCustomerId: string): Promise<string | undefined>;
    upsertSubscription(update: SubscriptionUpdate): Promise<User | undefined>;
    private hydrateGardens;
}
