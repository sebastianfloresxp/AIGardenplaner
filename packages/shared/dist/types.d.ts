export type PlanTier = "free" | "premium";
export type PlantAccess = "free" | "premium";
export type PlantCategory = "vegetable" | "fruit" | "herb" | "flower" | "shrub" | "tree" | "groundcover" | "grass" | "vine";
export type SunRequirement = "full-sun" | "part-sun" | "part-shade" | "shade";
export type WaterRequirement = "low" | "moderate" | "high";
export type Drainage = "poor" | "average" | "well-drained";
export type SoilTexture = "sand" | "loam" | "clay" | "silt";
export type Goal = "vegetables" | "fruits" | "herbs" | "flowers" | "foliage" | "native-plants" | "pollinator-support" | "bird-habitat" | "wildlife-support" | "privacy-screening" | "erosion-control" | "low-maintenance" | "drought-tolerance";
export type HarvestGoal = "earliest-harvest" | "continuous-harvest" | "maximum-yield" | "fall-harvest" | "spring-harvest" | "summer-abundance" | "year-round-succession";
export type MaintenancePreference = "very-low" | "moderate" | "intensive";
export type AestheticGoal = "cottage" | "formal" | "modern" | "native-meadow" | "food-forest";
export interface OptimizationWeights {
    yield: number;
    beauty: number;
    biodiversity: number;
    pollinator: number;
    costEfficiency: number;
    waterEfficiency: number;
    easeOfMaintenance: number;
}
export interface SoilProfile {
    ph: number;
    organicMatter: number;
    drainage: Drainage;
    texture: SoilTexture;
    nitrogen: "low" | "medium" | "high";
    phosphorus: "low" | "medium" | "high";
    potassium: "low" | "medium" | "high";
}
export interface Plant {
    id: string;
    access: PlantAccess;
    name: string;
    scientificName: string;
    category: PlantCategory;
    hardinessZones: [number, number];
    sunRequirements: SunRequirement[];
    soilPreferences: {
        drainage: Drainage[];
        textures: SoilTexture[];
    };
    soilPhRange: [number, number];
    waterRequirement: WaterRequirement;
    matureWidthCm: number;
    matureHeightCm: number;
    rootDepthCm: number;
    companions: string[];
    antagonists: string[];
    pollinatorValue: number;
    edibility: "none" | "leaf" | "fruit" | "root" | "flower" | "seed" | "stem" | "herb";
    bloomSeason: string[];
    harvestSeason: string[];
    nativeRange: string;
    deerResistance: number;
    pestSusceptibility: string[];
    daysToMaturity: number;
    maintenance: number;
    estimatedCostUsd: number;
    yieldPotential: number;
    beautyValue: number;
    biodiversityValue: number;
    diseaseFamilies: string[];
    plantingDepthCm: number;
}
export type FeatureType = "property" | "house" | "lawn" | "garden-bed" | "water" | "tree" | "shrub" | "path" | "driveway" | "fence" | "shade" | "structure" | "existing-planting";
export type ShapeKind = "rectangle" | "polygon" | "circle" | "freehand";
export interface Point {
    x: number;
    y: number;
}
export interface PropertyFeature {
    id: string;
    type: FeatureType;
    label: string;
    shape: ShapeKind;
    points: Point[];
    radius?: number;
    heightCm?: number;
    existingPlantIds?: string[];
}
export interface ClimateProfile {
    location: string;
    zone: string;
    zoneNumber: number;
    lastFrost: string;
    firstFrost: string;
    growingSeasonDays: number;
    monthlyAverageTempsC: number[];
    monthlyRainfallMm: number[];
    monthlySunlightHours: number[];
    heatRisk: "low" | "medium" | "high";
    droughtRisk: "low" | "medium" | "high";
    source: string;
}
export interface GardenPreferences {
    tier: PlanTier;
    goals: Goal[];
    soil: SoilProfile;
    harvestGoal?: HarvestGoal;
    maintenance: MaintenancePreference;
    aestheticGoal?: AestheticGoal;
    weights: OptimizationWeights;
    compassDegrees: number;
}
export interface GardenInput {
    name: string;
    location: string;
    widthMeters: number;
    heightMeters: number;
    features: PropertyFeature[];
    preferences: GardenPreferences;
    climate: ClimateProfile;
}
export interface PlantPlacement {
    id: string;
    plantId: string;
    plantName: string;
    x: number;
    y: number;
    bedId: string;
    quantity: number;
    score: number;
    sunExposure: SunRequirement;
    rationale: string[];
    companionNotes: string[];
    careSummary: string;
}
export interface ProposedBed {
    id: string;
    label: string;
    points: Point[];
    areaSqM: number;
    sunlight: SunRequirement;
    soilNotes: string[];
}
export interface OptimizationBreakdown {
    yieldScore: number;
    companionScore: number;
    pollinatorScore: number;
    seasonalCoverageScore: number;
    biodiversityScore: number;
    aestheticScore: number;
    spaceUtilizationScore: number;
    maintenanceCost: number;
    waterDemand: number;
    plantConflictPenalty: number;
    diseaseRiskPenalty: number;
    shadingPenalty: number;
    totalScore: number;
}
export interface GardenPlan {
    id: string;
    gardenName: string;
    beds: ProposedBed[];
    placements: PlantPlacement[];
    climate: ClimateProfile;
    selectedPlants: Plant[];
    score: OptimizationBreakdown;
    explanations: string[];
    shoppingList: ShoppingItem[];
    calendar: PlantingCalendarItem[];
}
export interface PlantingCalendarItem {
    plantId: string;
    plantName: string;
    seedStartDate?: string;
    indoorSowDate?: string;
    outdoorSowDate?: string;
    transplantDate?: string;
    harvestStart?: string;
    harvestEnd?: string;
    bloomStart?: string;
    bloomEnd?: string;
    notes: string;
}
export interface ShoppingItem {
    label: string;
    category: "plant" | "seed" | "soil" | "amendment" | "mulch" | "support";
    quantity: number;
    unit: string;
    estimatedCostUsd: number;
}
export interface ApiEnvelope<T> {
    data: T;
}
