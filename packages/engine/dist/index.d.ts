import { plantDatabaseStats, type ClimateProfile, type GardenInput, type GardenPlan, type Plant, type PlantingCalendarItem } from "@gardenplanner/shared";
export interface EngineOptions {
    maxSlots?: number;
    beamWidth?: number;
}
export declare function lookupClimate(location: string): ClimateProfile;
export declare function generateGardenPlan(input: GardenInput, options?: EngineOptions): GardenPlan;
export declare function generatePlantingCalendar(plants: Plant[], climate: ClimateProfile): PlantingCalendarItem[];
export { plantDatabaseStats };
