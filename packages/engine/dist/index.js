import { freePlants, plantDatabaseStats, plantsForTier } from "@gardenplanner/shared";
const defaultClimate = {
    location: "Philadelphia, PA",
    zone: "7b",
    zoneNumber: 7,
    lastFrost: "2026-04-10",
    firstFrost: "2026-10-30",
    growingSeasonDays: 203,
    monthlyAverageTempsC: [1, 3, 7, 13, 18, 23, 26, 25, 21, 14, 8, 3],
    monthlyRainfallMm: [78, 70, 92, 88, 94, 86, 105, 98, 92, 82, 78, 84],
    monthlySunlightHours: [145, 158, 198, 225, 258, 282, 292, 266, 225, 190, 150, 135],
    heatRisk: "medium",
    droughtRisk: "medium",
    source: "GardenPlanner regional climate model"
};
const climateCatalog = [
    defaultClimate,
    {
        location: "New York, NY",
        zone: "7b",
        zoneNumber: 7,
        lastFrost: "2026-04-05",
        firstFrost: "2026-11-05",
        growingSeasonDays: 214,
        monthlyAverageTempsC: [1, 2, 6, 12, 17, 22, 25, 24, 20, 14, 8, 3],
        monthlyRainfallMm: [85, 78, 105, 98, 102, 95, 116, 108, 98, 92, 88, 92],
        monthlySunlightHours: [154, 163, 213, 225, 256, 271, 289, 268, 225, 192, 150, 140],
        heatRisk: "medium",
        droughtRisk: "low",
        source: "GardenPlanner regional climate model"
    },
    {
        location: "Boston, MA",
        zone: "6b",
        zoneNumber: 6,
        lastFrost: "2026-04-25",
        firstFrost: "2026-10-20",
        growingSeasonDays: 178,
        monthlyAverageTempsC: [-1, 0, 4, 10, 15, 20, 23, 22, 18, 12, 6, 1],
        monthlyRainfallMm: [88, 82, 108, 100, 90, 86, 82, 86, 92, 100, 104, 96],
        monthlySunlightHours: [150, 160, 205, 225, 260, 275, 290, 270, 220, 185, 145, 135],
        heatRisk: "low",
        droughtRisk: "low",
        source: "GardenPlanner regional climate model"
    },
    {
        location: "Chicago, IL",
        zone: "6a",
        zoneNumber: 6,
        lastFrost: "2026-04-30",
        firstFrost: "2026-10-15",
        growingSeasonDays: 168,
        monthlyAverageTempsC: [-4, -2, 4, 10, 16, 22, 25, 24, 20, 12, 5, -1],
        monthlyRainfallMm: [44, 48, 66, 86, 96, 102, 96, 100, 86, 78, 66, 52],
        monthlySunlightHours: [135, 152, 198, 225, 270, 300, 315, 285, 235, 190, 135, 118],
        heatRisk: "medium",
        droughtRisk: "medium",
        source: "GardenPlanner regional climate model"
    },
    {
        location: "Austin, TX",
        zone: "8b",
        zoneNumber: 8,
        lastFrost: "2026-02-20",
        firstFrost: "2026-12-05",
        growingSeasonDays: 288,
        monthlyAverageTempsC: [10, 12, 16, 21, 25, 29, 31, 31, 27, 22, 16, 11],
        monthlyRainfallMm: [54, 58, 70, 66, 112, 96, 50, 58, 76, 92, 62, 56],
        monthlySunlightHours: [170, 178, 225, 250, 275, 305, 330, 310, 260, 235, 185, 165],
        heatRisk: "high",
        droughtRisk: "high",
        source: "GardenPlanner regional climate model"
    },
    {
        location: "Denver, CO",
        zone: "6a",
        zoneNumber: 6,
        lastFrost: "2026-05-05",
        firstFrost: "2026-10-05",
        growingSeasonDays: 153,
        monthlyAverageTempsC: [0, 2, 6, 10, 15, 21, 24, 23, 18, 11, 5, 0],
        monthlyRainfallMm: [14, 17, 32, 44, 56, 42, 48, 40, 33, 28, 20, 15],
        monthlySunlightHours: [215, 220, 255, 285, 310, 335, 340, 315, 280, 250, 215, 205],
        heatRisk: "medium",
        droughtRisk: "high",
        source: "GardenPlanner regional climate model"
    },
    {
        location: "Seattle, WA",
        zone: "8b",
        zoneNumber: 8,
        lastFrost: "2026-03-25",
        firstFrost: "2026-11-15",
        growingSeasonDays: 235,
        monthlyAverageTempsC: [6, 7, 9, 11, 15, 18, 21, 21, 18, 13, 9, 6],
        monthlyRainfallMm: [140, 100, 110, 78, 54, 40, 18, 22, 45, 92, 155, 150],
        monthlySunlightHours: [75, 108, 178, 210, 255, 270, 310, 280, 210, 145, 80, 65],
        heatRisk: "low",
        droughtRisk: "medium",
        source: "GardenPlanner regional climate model"
    },
    {
        location: "San Francisco, CA",
        zone: "10a",
        zoneNumber: 10,
        lastFrost: "2026-01-20",
        firstFrost: "2026-12-30",
        growingSeasonDays: 344,
        monthlyAverageTempsC: [11, 12, 13, 13, 14, 15, 15, 16, 17, 16, 13, 11],
        monthlyRainfallMm: [112, 98, 72, 36, 18, 4, 1, 2, 7, 28, 70, 104],
        monthlySunlightHours: [175, 190, 235, 270, 300, 315, 300, 285, 255, 230, 180, 160],
        heatRisk: "low",
        droughtRisk: "high",
        source: "GardenPlanner regional climate model"
    },
    {
        location: "Miami, FL",
        zone: "11a",
        zoneNumber: 11,
        lastFrost: "2026-01-01",
        firstFrost: "2026-12-31",
        growingSeasonDays: 365,
        monthlyAverageTempsC: [21, 22, 23, 25, 27, 29, 30, 30, 29, 27, 24, 22],
        monthlyRainfallMm: [50, 58, 70, 82, 140, 246, 165, 190, 210, 160, 78, 54],
        monthlySunlightHours: [220, 215, 260, 280, 300, 290, 310, 290, 255, 245, 220, 210],
        heatRisk: "high",
        droughtRisk: "medium",
        source: "GardenPlanner regional climate model"
    },
    {
        location: "Minneapolis, MN",
        zone: "5a",
        zoneNumber: 5,
        lastFrost: "2026-05-10",
        firstFrost: "2026-09-30",
        growingSeasonDays: 143,
        monthlyAverageTempsC: [-9, -6, 1, 9, 16, 22, 24, 23, 18, 10, 2, -6],
        monthlyRainfallMm: [25, 25, 48, 70, 86, 110, 100, 98, 78, 60, 42, 30],
        monthlySunlightHours: [145, 162, 205, 235, 285, 320, 335, 300, 235, 180, 130, 115],
        heatRisk: "low",
        droughtRisk: "medium",
        source: "GardenPlanner regional climate model"
    }
];
export function lookupClimate(location) {
    const normalized = location.trim().toLowerCase();
    const direct = climateCatalog.find((profile) => normalized.includes(profile.location.toLowerCase().split(",")[0]));
    if (direct)
        return { ...direct, location: location || direct.location };
    const zipPrefix = normalized.match(/\b(\d{1,3})/)?.[1];
    if (zipPrefix) {
        const prefix = Number(zipPrefix);
        if (prefix >= 10 && prefix <= 149)
            return { ...climateCatalog[1], location };
        if (prefix >= 150 && prefix <= 196)
            return { ...defaultClimate, location };
        if (prefix >= 900 && prefix <= 966)
            return { ...climateCatalog[7], location };
        if (prefix >= 800 && prefix <= 816)
            return { ...climateCatalog[5], location };
        if (prefix >= 330 && prefix <= 349)
            return { ...climateCatalog[8], location };
        if (prefix >= 730 && prefix <= 799)
            return { ...climateCatalog[4], location };
        if (prefix >= 980 && prefix <= 994)
            return { ...climateCatalog[6], location };
        if (prefix >= 550 && prefix <= 567)
            return { ...climateCatalog[9], location };
    }
    return { ...defaultClimate, location: location || defaultClimate.location };
}
export function generateGardenPlan(input, options = {}) {
    const tierPlants = plantsForTier(input.preferences.tier);
    const plants = tierPlants.length > 0 ? tierPlants : freePlants;
    const beds = deriveBeds(input);
    const slots = deriveCandidateSlots(input, beds).slice(0, options.maxSlots ?? 42);
    const optionGrid = slots.map((slot) => plants
        .map((plant) => scorePlantForSlot(input, plant, slot))
        .filter((candidate) => Boolean(candidate))
        .sort((a, b) => b.baseScore - a.baseScore)
        .slice(0, input.preferences.tier === "premium" ? 8 : 5));
    const initial = {
        placements: [],
        selectedPlants: [],
        raw: {
            yieldScore: 0,
            companionScore: 0,
            pollinatorScore: 0,
            seasonalCoverageScore: 0,
            biodiversityScore: 0,
            aestheticScore: 0,
            spaceUtilizationScore: 0,
            maintenanceCost: 0,
            waterDemand: 0,
            plantConflictPenalty: 0,
            diseaseRiskPenalty: 0,
            shadingPenalty: 0
        },
        usedSlots: new Set(),
        plantCounts: new Map(),
        categories: new Set(),
        seasons: new Set(),
        families: new Map()
    };
    let beam = [initial];
    const beamWidth = options.beamWidth ?? (input.preferences.tier === "premium" ? 12 : 8);
    optionGrid.forEach((optionsForSlot, slotIndex) => {
        const expanded = [];
        for (const plan of beam) {
            expanded.push(plan);
            for (const option of optionsForSlot) {
                if (plan.usedSlots.has(option.slot.id))
                    continue;
                expanded.push(addOptionToPlan(input, plan, option, slotIndex));
            }
        }
        beam = expanded.sort((a, b) => totalScore(b.raw) - totalScore(a.raw)).slice(0, beamWidth);
    });
    const best = beam.sort((a, b) => totalScore(b.raw) - totalScore(a.raw))[0] ?? initial;
    const selectedPlants = uniquePlants(best.selectedPlants);
    const breakdown = normalizeBreakdown(best.raw, slots.length || 1);
    const calendar = generatePlantingCalendar(selectedPlants, input.climate);
    const shoppingList = generateShoppingList(best.placements, selectedPlants, beds);
    return {
        id: `plan-${slug(input.name)}-${hashPlan(best.placements)}`,
        gardenName: input.name,
        beds,
        placements: best.placements,
        climate: input.climate,
        selectedPlants,
        score: breakdown,
        explanations: buildPlanExplanations(input, best, breakdown),
        shoppingList,
        calendar
    };
}
function deriveBeds(input) {
    const gardenFeatures = input.features.filter((feature) => feature.type === "garden-bed");
    const fallbackFeatures = gardenFeatures.length
        ? gardenFeatures
        : input.features.filter((feature) => feature.type === "lawn" || feature.type === "property");
    const source = fallbackFeatures.length > 0
        ? fallbackFeatures
        : [
            {
                id: "default-bed",
                type: "garden-bed",
                label: "Primary planning area",
                shape: "rectangle",
                points: [
                    { x: 8, y: 12 },
                    { x: 92, y: 86 }
                ]
            }
        ];
    return source.map((feature, index) => {
        const points = featureToPolygon(feature);
        const area = Math.max(1, polygonArea(points) * (input.widthMeters * input.heightMeters) * 0.0001);
        const sunlight = classifySun(estimateSunScore(input, centroid(points), true));
        return {
            id: feature.id,
            label: feature.label || `Planning bed ${index + 1}`,
            points,
            areaSqM: round(area, 1),
            sunlight,
            soilNotes: soilNotes(input)
        };
    });
}
function deriveCandidateSlots(input, beds) {
    const blockers = input.features.filter((feature) => ["house", "water", "path", "driveway", "structure", "existing-planting"].includes(feature.type));
    const slots = [];
    for (const bed of beds) {
        const bounds = boundsOf(bed.points);
        const bedArea = Math.max(1, bed.areaSqM);
        const targetCount = clamp(Math.round(bedArea / 1.8), 4, 18);
        const columns = Math.ceil(Math.sqrt(targetCount * 1.35));
        const rows = Math.ceil(targetCount / columns);
        for (let row = 0; row < rows; row += 1) {
            for (let column = 0; column < columns; column += 1) {
                const x = bounds.minX + ((column + 0.5) / columns) * (bounds.maxX - bounds.minX);
                const y = bounds.minY + ((row + 0.5) / rows) * (bounds.maxY - bounds.minY);
                const point = { x, y };
                if (!pointInPolygon(point, bed.points))
                    continue;
                if (blockers.some((feature) => pointInFeature(point, feature)))
                    continue;
                const sunScore = estimateSunScore(input, point);
                slots.push({
                    id: `${bed.id}-${row}-${column}`,
                    bedId: bed.id,
                    x: round(x, 2),
                    y: round(y, 2),
                    sun: classifySun(sunScore),
                    sunScore,
                    areaWeight: bedArea / targetCount
                });
            }
        }
    }
    return slots.sort((a, b) => b.sunScore - a.sunScore || a.y - b.y || a.x - b.x);
}
function scorePlantForSlot(input, plant, slot) {
    const { climate, preferences } = input;
    if (climate.zoneNumber < plant.hardinessZones[0] || climate.zoneNumber > plant.hardinessZones[1]) {
        return undefined;
    }
    const reasons = [];
    const weights = preferences.weights;
    const soil = preferences.soil;
    const sunFit = sunCompatibility(slot.sun, plant.sunRequirements);
    const phFit = rangeFit(soil.ph, plant.soilPhRange);
    const drainageFit = plant.soilPreferences.drainage.includes(soil.drainage) ? 1 : 0.55;
    const textureFit = plant.soilPreferences.textures.includes(soil.texture) ? 1 : 0.65;
    const waterPenalty = waterDemand(plant) * (weights.waterEfficiency / 10);
    const maintenancePenalty = plant.maintenance * maintenanceMultiplier(preferences.maintenance);
    const shadePenalty = Math.max(0, 1 - sunFit) * 8;
    const soilPenalty = (1 - phFit) * 5 + (1 - drainageFit) * 3 + (1 - textureFit) * 2;
    if (sunFit < 0.45 || phFit < 0.35)
        return undefined;
    const goalScore = scoreGoals(input, plant);
    const harvestScore = scoreHarvestGoal(input, plant);
    const aestheticScore = scoreAesthetic(input, plant);
    const baseScore = weights.yield * plant.yieldPotential * 0.85 +
        weights.pollinator * plant.pollinatorValue * 0.75 +
        weights.beauty * plant.beautyValue * 0.65 +
        weights.biodiversity * plant.biodiversityValue * 0.7 +
        weights.costEfficiency * (10 - Math.min(10, plant.estimatedCostUsd / 10)) * 0.25 +
        weights.waterEfficiency * (10 - waterDemand(plant)) * 0.35 +
        weights.easeOfMaintenance * (10 - plant.maintenance) * 0.4 +
        goalScore +
        harvestScore +
        aestheticScore +
        sunFit * 8 +
        phFit * 5 +
        drainageFit * 3 +
        textureFit * 2 -
        waterPenalty -
        maintenancePenalty -
        shadePenalty -
        soilPenalty;
    reasons.push(`${plant.name} fits USDA zone ${climate.zone}.`);
    reasons.push(`Sun model rated this position ${slot.sun.replace("-", " ")} with ${Math.round(slot.sunScore * 100)}% exposure.`);
    if (phFit > 0.85)
        reasons.push(`Soil pH ${soil.ph.toFixed(1)} is inside the preferred ${plant.soilPhRange[0]}-${plant.soilPhRange[1]} range.`);
    if (goalScore > 8)
        reasons.push("It directly supports the selected garden goals.");
    if (plant.pollinatorValue >= 8)
        reasons.push("High pollinator value improves biodiversity and seasonal coverage.");
    if (plant.waterRequirement === "low")
        reasons.push("Low water demand supports efficient irrigation planning.");
    return {
        slot,
        plant,
        baseScore,
        penalties: {
            water: waterPenalty,
            maintenance: maintenancePenalty,
            shade: shadePenalty,
            soil: soilPenalty
        },
        reasons
    };
}
function addOptionToPlan(input, plan, option, index) {
    const plant = option.plant;
    const raw = { ...plan.raw };
    const quantity = quantityFor(option.slot, plant);
    const companionNotes = [];
    let companionDelta = 0;
    let conflictDelta = 0;
    let diseaseDelta = 0;
    for (const placed of plan.placements) {
        const distance = Math.hypot(placed.x - option.slot.x, placed.y - option.slot.y);
        if (distance > 22)
            continue;
        const existing = plan.selectedPlants.find((candidate) => candidate.id === placed.plantId);
        if (!existing)
            continue;
        if (plant.companions.includes(existing.id) || existing.companions.includes(plant.id)) {
            companionDelta += 5 * proximityWeight(distance);
            companionNotes.push(`Near ${existing.name}, a beneficial companion.`);
        }
        if (plant.antagonists.includes(existing.id) || existing.antagonists.includes(plant.id)) {
            conflictDelta += 8 * proximityWeight(distance);
            companionNotes.push(`Kept under penalty because ${existing.name} has a known conflict.`);
        }
        const familyOverlap = plant.diseaseFamilies.some((family) => existing.diseaseFamilies.includes(family));
        if (familyOverlap)
            diseaseDelta += 2.5 * proximityWeight(distance);
    }
    const categories = new Set(plan.categories);
    categories.add(plant.category);
    const seasons = new Set(plan.seasons);
    [...plant.harvestSeason, ...plant.bloomSeason].forEach((season) => seasons.add(season));
    const families = new Map(plan.families);
    plant.diseaseFamilies.forEach((family) => families.set(family, (families.get(family) ?? 0) + 1));
    const plantCounts = new Map(plan.plantCounts);
    plantCounts.set(plant.id, (plantCounts.get(plant.id) ?? 0) + quantity);
    raw.yieldScore += plant.yieldPotential * quantity * 0.7;
    raw.companionScore += companionDelta;
    raw.pollinatorScore += plant.pollinatorValue * Math.min(3, quantity) * 0.55;
    raw.seasonalCoverageScore += seasons.size > plan.seasons.size ? 4 : 0.5;
    raw.biodiversityScore += categories.size > plan.categories.size ? 5 : 0.75;
    raw.aestheticScore += plant.beautyValue * 0.8 + scoreAesthetic(input, plant) * 0.25;
    raw.spaceUtilizationScore += Math.min(8, option.slot.areaWeight / Math.max(0.2, Math.pow(plant.matureWidthCm / 100, 2)));
    raw.maintenanceCost += option.penalties.maintenance + plant.maintenance * quantity * 0.15;
    raw.waterDemand += option.penalties.water + waterDemand(plant) * quantity * 0.12;
    raw.plantConflictPenalty += conflictDelta;
    raw.diseaseRiskPenalty += diseaseDelta + Math.max(0, (families.get(plant.diseaseFamilies[0]) ?? 0) - 3) * 1.5;
    raw.shadingPenalty += option.penalties.shade;
    const placement = {
        id: `placement-${index}-${plant.id}`,
        plantId: plant.id,
        plantName: plant.name,
        x: option.slot.x,
        y: option.slot.y,
        bedId: option.slot.bedId,
        quantity,
        score: round(option.baseScore + companionDelta - conflictDelta - diseaseDelta, 1),
        sunExposure: option.slot.sun,
        rationale: option.reasons.slice(0, 5),
        companionNotes: companionNotes.length ? companionNotes.slice(0, 4) : ["No close companion conflicts detected."],
        careSummary: careSummary(plant)
    };
    return {
        placements: [...plan.placements, placement],
        selectedPlants: [...plan.selectedPlants, plant],
        raw,
        usedSlots: new Set([...plan.usedSlots, option.slot.id]),
        plantCounts,
        categories,
        seasons,
        families
    };
}
export function generatePlantingCalendar(plants, climate) {
    const lastFrost = new Date(climate.lastFrost);
    const firstFrost = new Date(climate.firstFrost);
    return plants
        .map((plant) => {
        const coolSeason = plant.harvestSeason.some((season) => ["spring", "fall", "winter"].includes(season));
        const perennial = plant.daysToMaturity >= 365 || ["tree", "shrub", "groundcover", "grass"].includes(plant.category);
        const directSow = ["carrot", "radish", "beet", "pea", "bean", "corn", "lettuce", "spinach", "arugula"].some((token) => plant.id.includes(token));
        const startOffset = coolSeason ? -56 : -42;
        const transplantOffset = coolSeason ? -21 : 14;
        const outdoorOffset = directSow ? (coolSeason ? -28 : 10) : transplantOffset;
        const harvestStart = perennial
            ? addDays(lastFrost, plant.category === "tree" || plant.category === "shrub" ? 420 : 90)
            : addDays(lastFrost, outdoorOffset + plant.daysToMaturity);
        const harvestEnd = plant.harvestSeason.includes("fall") ? addDays(firstFrost, -7) : addDays(harvestStart, 35);
        const bloomStart = plant.bloomSeason.length ? seasonDate(climate, plant.bloomSeason[0], "start") : undefined;
        const bloomEnd = plant.bloomSeason.length ? seasonDate(climate, plant.bloomSeason[plant.bloomSeason.length - 1], "end") : undefined;
        return {
            plantId: plant.id,
            plantName: plant.name,
            seedStartDate: perennial ? undefined : formatDate(addDays(lastFrost, startOffset)),
            indoorSowDate: directSow || perennial ? undefined : formatDate(addDays(lastFrost, startOffset)),
            outdoorSowDate: perennial ? formatDate(addDays(lastFrost, 7)) : formatDate(addDays(lastFrost, outdoorOffset)),
            transplantDate: directSow || perennial ? undefined : formatDate(addDays(lastFrost, transplantOffset)),
            harvestStart: plant.harvestSeason.length ? formatDate(harvestStart) : undefined,
            harvestEnd: plant.harvestSeason.length ? formatDate(harvestEnd) : undefined,
            bloomStart,
            bloomEnd,
            notes: calendarNote(plant, climate)
        };
    })
        .sort((a, b) => (a.outdoorSowDate ?? a.transplantDate ?? "").localeCompare(b.outdoorSowDate ?? b.transplantDate ?? ""));
}
function generateShoppingList(placements, selectedPlants, beds) {
    const plantMap = new Map(selectedPlants.map((plant) => [plant.id, plant]));
    const byPlant = new Map();
    placements.forEach((placement) => byPlant.set(placement.plantId, (byPlant.get(placement.plantId) ?? 0) + placement.quantity));
    const plantItems = Array.from(byPlant.entries()).map(([plantId, quantity]) => {
        const plant = plantMap.get(plantId);
        return {
            label: plant?.name ?? plantId,
            category: plant && ["tree", "shrub", "groundcover", "grass"].includes(plant.category) ? "plant" : "seed",
            quantity,
            unit: quantity > 1 ? "starts/seeds" : "start/packet",
            estimatedCostUsd: round((plant?.estimatedCostUsd ?? 4) * quantity, 2)
        };
    });
    const totalArea = beds.reduce((sum, bed) => sum + bed.areaSqM, 0);
    return [
        ...plantItems,
        {
            label: "Finished compost",
            category: "soil",
            quantity: Math.ceil(totalArea * 0.05 * 100) / 100,
            unit: "cubic meters",
            estimatedCostUsd: round(totalArea * 2.4, 2)
        },
        {
            label: "Organic mulch",
            category: "mulch",
            quantity: Math.ceil(totalArea * 0.04 * 100) / 100,
            unit: "cubic meters",
            estimatedCostUsd: round(totalArea * 1.8, 2)
        },
        {
            label: "Plant supports and trellis clips",
            category: "support",
            quantity: Math.max(1, Math.ceil(placements.filter((placement) => placement.plantName.match(/Tomato|Cucumber|Pea|Grape|Kiwi/)).length)),
            unit: "sets",
            estimatedCostUsd: 18
        }
    ];
}
function buildPlanExplanations(input, plan, breakdown) {
    const goals = input.preferences.goals.map((goal) => goal.replaceAll("-", " ")).join(", ");
    return [
        `The optimizer evaluated ${plantsForTier(input.preferences.tier).length} plants against geometry, USDA zone ${input.climate.zone}, soil, sun exposure, and selected goals${goals ? `: ${goals}` : "."}`,
        `Compass rotation of ${input.preferences.compassDegrees} degrees was used to favor south and west exposure for heat-loving crops while protecting shade-tolerant plants.`,
        `The chosen layout scores ${Math.round(breakdown.totalScore)} overall, with strongest contributions from yield (${Math.round(breakdown.yieldScore)}), biodiversity (${Math.round(breakdown.biodiversityScore)}), and pollinator support (${Math.round(breakdown.pollinatorScore)}).`,
        `Disease risk is controlled by penalizing repeated plant families in adjacent slots and by separating known antagonists when alternatives exist.`,
        plan.placements.length
            ? `${plan.placements.length} placement zones were selected, producing ${plan.selectedPlants.length} unique plant decisions and a shopping list with grouped quantities.`
            : "No placements were selected. Adjust goals, soil pH, hardiness zone, or available garden-bed geometry to widen the feasible space."
    ];
}
function normalizeBreakdown(raw, slotCount) {
    const scaled = {
        yieldScore: raw.yieldScore,
        companionScore: raw.companionScore,
        pollinatorScore: raw.pollinatorScore,
        seasonalCoverageScore: raw.seasonalCoverageScore,
        biodiversityScore: raw.biodiversityScore,
        aestheticScore: raw.aestheticScore,
        spaceUtilizationScore: raw.spaceUtilizationScore,
        maintenanceCost: raw.maintenanceCost,
        waterDemand: raw.waterDemand,
        plantConflictPenalty: raw.plantConflictPenalty,
        diseaseRiskPenalty: raw.diseaseRiskPenalty,
        shadingPenalty: raw.shadingPenalty
    };
    const total = scaled.yieldScore +
        scaled.companionScore +
        scaled.pollinatorScore +
        scaled.seasonalCoverageScore +
        scaled.biodiversityScore +
        scaled.aestheticScore +
        scaled.spaceUtilizationScore -
        scaled.maintenanceCost -
        scaled.waterDemand -
        scaled.plantConflictPenalty -
        scaled.diseaseRiskPenalty -
        scaled.shadingPenalty;
    return {
        yieldScore: round((scaled.yieldScore / slotCount) * 10, 1),
        companionScore: round(scaled.companionScore, 1),
        pollinatorScore: round((scaled.pollinatorScore / slotCount) * 10, 1),
        seasonalCoverageScore: round(scaled.seasonalCoverageScore * 3, 1),
        biodiversityScore: round(scaled.biodiversityScore * 3, 1),
        aestheticScore: round((scaled.aestheticScore / slotCount) * 10, 1),
        spaceUtilizationScore: round(scaled.spaceUtilizationScore * 2, 1),
        maintenanceCost: round(scaled.maintenanceCost, 1),
        waterDemand: round(scaled.waterDemand, 1),
        plantConflictPenalty: round(scaled.plantConflictPenalty, 1),
        diseaseRiskPenalty: round(scaled.diseaseRiskPenalty, 1),
        shadingPenalty: round(scaled.shadingPenalty, 1),
        totalScore: round(total, 1)
    };
}
function totalScore(raw) {
    return (raw.yieldScore +
        raw.companionScore +
        raw.pollinatorScore +
        raw.seasonalCoverageScore +
        raw.biodiversityScore +
        raw.aestheticScore +
        raw.spaceUtilizationScore -
        raw.maintenanceCost -
        raw.waterDemand -
        raw.plantConflictPenalty -
        raw.diseaseRiskPenalty -
        raw.shadingPenalty);
}
function scoreGoals(input, plant) {
    const goals = input.preferences.goals;
    let score = 0;
    if (goals.includes("vegetables") && plant.category === "vegetable")
        score += 12;
    if (goals.includes("fruits") && plant.category === "fruit")
        score += 12;
    if (goals.includes("herbs") && plant.category === "herb")
        score += 10;
    if (goals.includes("flowers") && plant.category === "flower")
        score += 8;
    if (goals.includes("foliage") && ["shrub", "tree", "groundcover", "grass"].includes(plant.category))
        score += 6;
    if (goals.includes("native-plants") && plant.nativeRange.includes("North America"))
        score += 9;
    if (goals.includes("pollinator-support"))
        score += plant.pollinatorValue;
    if (goals.includes("bird-habitat") && ["tree", "shrub", "grass"].includes(plant.category))
        score += plant.biodiversityValue;
    if (goals.includes("wildlife-support"))
        score += plant.biodiversityValue * 0.8;
    if (goals.includes("privacy-screening") && (plant.category === "tree" || plant.category === "shrub") && plant.matureHeightCm > 180)
        score += 12;
    if (goals.includes("erosion-control") && ["groundcover", "grass", "shrub"].includes(plant.category))
        score += 8;
    if (goals.includes("low-maintenance"))
        score += Math.max(0, 10 - plant.maintenance);
    if (goals.includes("drought-tolerance") && plant.waterRequirement === "low")
        score += 9;
    return score;
}
function scoreHarvestGoal(input, plant) {
    switch (input.preferences.harvestGoal) {
        case "earliest-harvest":
            return Math.max(0, 100 - plant.daysToMaturity) / 8;
        case "continuous-harvest":
            return plant.harvestSeason.length * 4;
        case "maximum-yield":
            return plant.yieldPotential * 1.4;
        case "fall-harvest":
            return plant.harvestSeason.includes("fall") ? 8 : 0;
        case "spring-harvest":
            return plant.harvestSeason.includes("spring") ? 8 : 0;
        case "summer-abundance":
            return plant.harvestSeason.includes("summer") ? 8 : 0;
        case "year-round-succession":
            return plant.harvestSeason.length * 5 + (plant.daysToMaturity < 60 ? 4 : 0);
        default:
            return 0;
    }
}
function scoreAesthetic(input, plant) {
    switch (input.preferences.aestheticGoal) {
        case "cottage":
            return ["flower", "herb", "fruit"].includes(plant.category) ? plant.beautyValue : 0;
        case "formal":
            return ["shrub", "tree", "groundcover"].includes(plant.category) ? plant.beautyValue : 0;
        case "modern":
            return ["grass", "groundcover", "shrub"].includes(plant.category) ? plant.beautyValue : 0;
        case "native-meadow":
            return plant.nativeRange.includes("North America") && ["flower", "grass"].includes(plant.category) ? plant.biodiversityValue + 3 : 0;
        case "food-forest":
            return ["tree", "shrub", "fruit", "herb", "groundcover"].includes(plant.category) ? plant.yieldPotential + plant.biodiversityValue * 0.5 : 0;
        default:
            return 0;
    }
}
function estimateSunScore(input, point, ignoreShadeFeatures = false) {
    const rotated = rotatePoint(point, { x: 50, y: 50 }, -input.preferences.compassDegrees);
    const southExposure = clamp((rotated.y - 10) / 80, 0, 1);
    const westExposure = clamp((rotated.x - 10) / 80, 0, 1);
    let score = 0.48 + southExposure * 0.32 + westExposure * 0.2;
    if (!ignoreShadeFeatures) {
        const shadeFeatures = input.features.filter((feature) => ["tree", "structure", "house", "shade"].includes(feature.type));
        for (const feature of shadeFeatures) {
            const center = centroid(featureToPolygon(feature));
            const distance = Math.hypot(point.x - center.x, point.y - center.y);
            const heightInfluence = clamp((feature.heightCm ?? (feature.type === "tree" ? 450 : 300)) / 600, 0.2, 1.2);
            const isAfternoonShadow = rotatePoint(center, { x: 50, y: 50 }, -input.preferences.compassDegrees).x < rotated.x;
            const shadowReach = feature.type === "tree" ? 22 * heightInfluence : 16 * heightInfluence;
            if (distance < shadowReach) {
                score -= (feature.type === "shade" ? 0.35 : 0.18) * proximityWeight(distance, shadowReach);
                if (isAfternoonShadow)
                    score -= 0.08;
            }
        }
    }
    return clamp(score, 0.05, 1);
}
function classifySun(score) {
    if (score >= 0.78)
        return "full-sun";
    if (score >= 0.55)
        return "part-sun";
    if (score >= 0.32)
        return "part-shade";
    return "shade";
}
function sunCompatibility(actual, required) {
    if (required.includes(actual))
        return 1;
    const order = ["shade", "part-shade", "part-sun", "full-sun"];
    const actualIndex = order.indexOf(actual);
    const nearest = Math.min(...required.map((requirement) => Math.abs(order.indexOf(requirement) - actualIndex)));
    return nearest === 1 ? 0.7 : nearest === 2 ? 0.45 : 0.2;
}
function rangeFit(value, [min, max]) {
    if (value >= min && value <= max)
        return 1;
    const distance = value < min ? min - value : value - max;
    return clamp(1 - distance / 1.5, 0, 1);
}
function waterDemand(plant) {
    const table = {
        low: 2.5,
        moderate: 5.5,
        high: 8.5
    };
    return table[plant.waterRequirement];
}
function maintenanceMultiplier(preference) {
    if (preference === "very-low")
        return 1.3;
    if (preference === "intensive")
        return 0.45;
    return 0.8;
}
function quantityFor(slot, plant) {
    const spacingSqM = Math.max(0.08, Math.pow(plant.matureWidthCm / 100, 2));
    if (plant.category === "tree" || plant.category === "shrub")
        return 1;
    const cap = plant.category === "herb" || plant.category === "flower" ? 4 : plant.category === "groundcover" ? 6 : 8;
    return clamp(Math.floor(slot.areaWeight / spacingSqM), 1, cap);
}
function careSummary(plant) {
    const water = plant.waterRequirement === "low" ? "water deeply but infrequently" : plant.waterRequirement === "high" ? "keep evenly moist" : "water when the top soil begins to dry";
    return `${water}; prefers ${plant.sunRequirements.map((sun) => sun.replace("-", " ")).join(" or ")}; typical maturity ${plant.daysToMaturity} days.`;
}
function calendarNote(plant, climate) {
    if (plant.daysToMaturity >= 365) {
        return `Perennial placement is climate-fit for zone ${climate.zone}; prioritize establishment watering in year one.`;
    }
    if (plant.harvestSeason.includes("fall")) {
        return "Use succession timing so the final crop matures before first frost.";
    }
    if (plant.waterRequirement === "high") {
        return "Mulch and monitor moisture during heat waves.";
    }
    return "Dates are frost-adjusted and can be succession-planted where spacing allows.";
}
function soilNotes(input) {
    const notes = [`pH ${input.preferences.soil.ph.toFixed(1)}`, `${input.preferences.soil.texture} texture`, `${input.preferences.soil.drainage} drainage`];
    if (input.preferences.soil.organicMatter < 3)
        notes.push("add compost to lift organic matter");
    if (input.preferences.soil.drainage === "poor")
        notes.push("favor raised beds or moisture-tolerant plants");
    return notes;
}
function featureToPolygon(feature) {
    if (feature.shape === "rectangle" && feature.points.length >= 2) {
        const [a, b] = feature.points;
        return [
            { x: a.x, y: a.y },
            { x: b.x, y: a.y },
            { x: b.x, y: b.y },
            { x: a.x, y: b.y }
        ];
    }
    if (feature.shape === "circle" && feature.points[0]) {
        const radius = feature.radius ?? 8;
        return Array.from({ length: 20 }, (_, index) => {
            const angle = (Math.PI * 2 * index) / 20;
            return { x: feature.points[0].x + Math.cos(angle) * radius, y: feature.points[0].y + Math.sin(angle) * radius };
        });
    }
    return feature.points.length >= 3 ? feature.points : [{ x: 10, y: 10 }, { x: 90, y: 10 }, { x: 90, y: 90 }, { x: 10, y: 90 }];
}
function pointInFeature(point, feature) {
    if (feature.shape === "circle" && feature.points[0]) {
        return Math.hypot(point.x - feature.points[0].x, point.y - feature.points[0].y) <= (feature.radius ?? 8);
    }
    return pointInPolygon(point, featureToPolygon(feature));
}
function pointInPolygon(point, polygon) {
    let inside = false;
    for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i++) {
        const xi = polygon[i].x;
        const yi = polygon[i].y;
        const xj = polygon[j].x;
        const yj = polygon[j].y;
        const intersects = yi > point.y !== yj > point.y && point.x < ((xj - xi) * (point.y - yi)) / (yj - yi || 0.0001) + xi;
        if (intersects)
            inside = !inside;
    }
    return inside;
}
function polygonArea(points) {
    return Math.abs(points.reduce((sum, point, index) => {
        const next = points[(index + 1) % points.length];
        return sum + point.x * next.y - next.x * point.y;
    }, 0) / 2);
}
function centroid(points) {
    const total = points.reduce((sum, point) => ({ x: sum.x + point.x, y: sum.y + point.y }), { x: 0, y: 0 });
    return { x: total.x / points.length, y: total.y / points.length };
}
function boundsOf(points) {
    return points.reduce((bounds, point) => ({
        minX: Math.min(bounds.minX, point.x),
        minY: Math.min(bounds.minY, point.y),
        maxX: Math.max(bounds.maxX, point.x),
        maxY: Math.max(bounds.maxY, point.y)
    }), { minX: Infinity, minY: Infinity, maxX: -Infinity, maxY: -Infinity });
}
function rotatePoint(point, center, degrees) {
    const radians = (degrees * Math.PI) / 180;
    const cos = Math.cos(radians);
    const sin = Math.sin(radians);
    const dx = point.x - center.x;
    const dy = point.y - center.y;
    return { x: center.x + dx * cos - dy * sin, y: center.y + dx * sin + dy * cos };
}
function proximityWeight(distance, max = 22) {
    return clamp(1 - distance / max, 0.1, 1);
}
function uniquePlants(input) {
    return Array.from(new Map(input.map((plant) => [plant.id, plant])).values()).sort((a, b) => a.name.localeCompare(b.name));
}
function addDays(date, days) {
    const next = new Date(date);
    next.setDate(next.getDate() + days);
    return next;
}
function seasonDate(climate, season, edge) {
    const lastFrost = new Date(climate.lastFrost);
    const firstFrost = new Date(climate.firstFrost);
    const seasonMap = {
        "early summer": [addDays(lastFrost, 35), addDays(lastFrost, 65)],
        spring: [addDays(lastFrost, -25), addDays(lastFrost, 50)],
        summer: [addDays(lastFrost, 45), addDays(firstFrost, -55)],
        "late summer": [addDays(firstFrost, -70), addDays(firstFrost, -35)],
        fall: [addDays(firstFrost, -50), addDays(firstFrost, 5)],
        winter: [addDays(firstFrost, 30), addDays(firstFrost, 95)]
    };
    const range = seasonMap[season] ?? seasonMap.summer;
    return formatDate(edge === "start" ? range[0] : range[1]);
}
function formatDate(date) {
    return date.toISOString().slice(0, 10);
}
function slug(input) {
    return input.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "") || "garden";
}
function hashPlan(placements) {
    const raw = placements.map((placement) => `${placement.plantId}:${placement.x}:${placement.y}`).join("|");
    let hash = 0;
    for (let index = 0; index < raw.length; index += 1) {
        hash = (hash * 31 + raw.charCodeAt(index)) >>> 0;
    }
    return hash.toString(36);
}
function clamp(value, min, max) {
    return Math.max(min, Math.min(max, value));
}
function round(value, decimals = 0) {
    const scale = Math.pow(10, decimals);
    return Math.round(value * scale) / scale;
}
export { plantDatabaseStats };
//# sourceMappingURL=index.js.map