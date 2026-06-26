import type { Plant, PlantCategory } from "./types.js";
export declare const plants: Plant[];
export declare const freePlants: Plant[];
export declare const premiumPlants: Plant[];
export declare function plantsForTier(tier: "free" | "premium"): Plant[];
export declare function getPlantById(id: string): Plant | undefined;
export declare const plantDatabaseStats: {
    total: number;
    free: number;
    premium: number;
    categories: PlantCategory[];
};
