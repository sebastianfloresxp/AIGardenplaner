import {
  CalendarDays,
  Circle,
  CloudSun,
  Compass,
  Download,
  FileText,
  Flower2,
  Home,
  Leaf,
  Lock,
  LogIn,
  Map,
  MousePointer2,
  Pentagon,
  PenLine,
  RotateCcw,
  Save,
  ScanLine,
  Settings2,
  ShoppingCart,
  Sprout,
  Square,
  Trees,
  Upload,
  Waves
} from "lucide-react";
import { useEffect, useMemo, useRef, useState, type ChangeEvent, type PointerEvent } from "react";
import { generateGardenPlan, lookupClimate, plantDatabaseStats } from "@gardenplanner/engine";
import {
  type AestheticGoal,
  type FeatureType,
  type GardenInput,
  type GardenPreferences,
  type Goal,
  type HarvestGoal,
  type MaintenancePreference,
  type PlanTier,
  type PlantPlacement,
  type Point,
  type PropertyFeature,
  type ShapeKind,
  type SoilProfile
} from "@gardenplanner/shared";

type Tab = "property" | "plan" | "calendar" | "climate" | "reports";
type Tool = "select" | "rectangle" | "polygon" | "circle" | "freehand";
type Screen = "landing" | "auth" | "workspace";
type Session = { token: string; user: { id: string; email: string; name: string; tier: PlanTier } };

const apiBase = import.meta.env.VITE_API_URL ?? "http://localhost:8080";

const goals: { id: Goal; label: string }[] = [
  { id: "vegetables", label: "Vegetables" },
  { id: "fruits", label: "Fruits" },
  { id: "herbs", label: "Herbs" },
  { id: "flowers", label: "Flowers" },
  { id: "native-plants", label: "Native" },
  { id: "pollinator-support", label: "Pollinators" },
  { id: "bird-habitat", label: "Bird habitat" },
  { id: "privacy-screening", label: "Privacy" },
  { id: "erosion-control", label: "Erosion" },
  { id: "low-maintenance", label: "Low care" },
  { id: "drought-tolerance", label: "Drought" }
];

const featureOptions: { type: FeatureType; label: string; color: string }[] = [
  { type: "garden-bed", label: "Garden bed", color: "#4f8f52" },
  { type: "lawn", label: "Lawn", color: "#84b46b" },
  { type: "house", label: "House", color: "#8b6d5a" },
  { type: "water", label: "Water", color: "#4d90b8" },
  { type: "tree", label: "Tree", color: "#2f6f47" },
  { type: "shrub", label: "Shrub", color: "#5f9b57" },
  { type: "path", label: "Path", color: "#a99472" },
  { type: "fence", label: "Fence", color: "#6d6256" },
  { type: "shade", label: "Shade", color: "#586d78" },
  { type: "structure", label: "Structure", color: "#75695f" }
];

const defaultSoil: SoilProfile = {
  ph: 6.6,
  organicMatter: 4.2,
  drainage: "well-drained",
  texture: "loam",
  nitrogen: "medium",
  phosphorus: "medium",
  potassium: "medium"
};

const defaultPreferences: GardenPreferences = {
  tier: "free",
  goals: ["vegetables", "herbs", "pollinator-support", "low-maintenance"],
  soil: defaultSoil,
  harvestGoal: "continuous-harvest",
  maintenance: "moderate",
  aestheticGoal: "cottage",
  weights: {
    yield: 8,
    beauty: 5,
    biodiversity: 6,
    pollinator: 7,
    costEfficiency: 5,
    waterEfficiency: 6,
    easeOfMaintenance: 7
  },
  compassDegrees: 0
};

const defaultFeatures: PropertyFeature[] = [
  {
    id: "property-default",
    type: "property",
    label: "Property",
    shape: "rectangle",
    points: [
      { x: 3, y: 4 },
      { x: 97, y: 96 }
    ]
  },
  {
    id: "house-default",
    type: "house",
    label: "House",
    shape: "rectangle",
    heightCm: 520,
    points: [
      { x: 12, y: 10 },
      { x: 42, y: 34 }
    ]
  },
  {
    id: "bed-east",
    type: "garden-bed",
    label: "Kitchen bed",
    shape: "rectangle",
    points: [
      { x: 55, y: 16 },
      { x: 90, y: 42 }
    ]
  },
  {
    id: "bed-south",
    type: "garden-bed",
    label: "Sunny border",
    shape: "polygon",
    points: [
      { x: 18, y: 60 },
      { x: 86, y: 58 },
      { x: 90, y: 86 },
      { x: 14, y: 88 }
    ]
  },
  {
    id: "tree-default",
    type: "tree",
    label: "Maple",
    shape: "circle",
    radius: 8,
    heightCm: 650,
    points: [{ x: 72, y: 44 }]
  },
  {
    id: "path-default",
    type: "path",
    label: "Walk",
    shape: "polygon",
    points: [
      { x: 38, y: 34 },
      { x: 45, y: 34 },
      { x: 52, y: 96 },
      { x: 46, y: 96 }
    ]
  }
];

const tabLabels: { id: Tab; label: string; Icon: typeof Map }[] = [
  { id: "property", label: "Property", Icon: Map },
  { id: "plan", label: "Plan", Icon: Sprout },
  { id: "calendar", label: "Calendar", Icon: CalendarDays },
  { id: "climate", label: "Climate", Icon: CloudSun },
  { id: "reports", label: "Reports", Icon: FileText }
];

export default function App() {
  const [screen, setScreen] = useState<Screen>("landing");
  const [tab, setTab] = useState<Tab>("property");
  const [gardenName, setGardenName] = useState("Backyard food and habitat plan");
  const [location, setLocation] = useState("Philadelphia, PA");
  const [widthMeters, setWidthMeters] = useState(24);
  const [heightMeters, setHeightMeters] = useState(18);
  const [features, setFeatures] = useState<PropertyFeature[]>(defaultFeatures);
  const [preferences, setPreferences] = useState<GardenPreferences>(defaultPreferences);
  const [tool, setTool] = useState<Tool>("rectangle");
  const [featureType, setFeatureType] = useState<FeatureType>("garden-bed");
  const [backgroundImage, setBackgroundImage] = useState<string | undefined>();
  const [selectedPlacementId, setSelectedPlacementId] = useState<string | undefined>();
  const [status, setStatus] = useState("Ready");
  const [session, setSession] = useState<Session | undefined>(() => {
    const raw = localStorage.getItem("gardenplanner-session");
    return raw ? (JSON.parse(raw) as Session) : undefined;
  });
  const [authMode, setAuthMode] = useState<"login" | "register">("register");
  const [authForm, setAuthForm] = useState({ name: "Sebastian", email: "demo@gardenplanner.test", password: "gardenplanner" });

  const climate = useMemo(() => lookupClimate(location), [location]);
  const tier = session?.user.tier ?? preferences.tier;
  const gardenInput = useMemo<GardenInput>(
    () => ({
      name: gardenName,
      location,
      widthMeters,
      heightMeters,
      features,
      climate,
      preferences: { ...preferences, tier }
    }),
    [gardenName, location, widthMeters, heightMeters, features, climate, preferences, tier]
  );

  const plan = useMemo(
    () => generateGardenPlan(gardenInput, { maxSlots: tier === "premium" ? 48 : 28, beamWidth: tier === "premium" ? 14 : 8 }),
    [gardenInput, tier]
  );

  const selectedPlacement = plan.placements.find((placement) => placement.id === selectedPlacementId) ?? plan.placements[0];
  const selectedPlant = plan.selectedPlants.find((plant) => plant.id === selectedPlacement?.plantId);

  useEffect(() => {
    setPreferences((current) => ({ ...current, tier: session?.user.tier ?? current.tier }));
  }, [session?.user.tier]);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const billingState = params.get("billing");
    if (!session || !billingState) return;
    const checkoutSessionId = params.get("session_id");
    if (billingState === "success" && checkoutSessionId) {
      void confirmCheckoutSession(checkoutSessionId);
    } else {
      void refreshSubscription(
        billingState === "success"
          ? "Checking your subscription with GardenPlanner..."
          : "Checkout was canceled. Your plan was not changed."
      );
    }
    window.history.replaceState({}, document.title, window.location.pathname);
  }, [session?.token]);

  function toggleGoal(goal: Goal) {
    setPreferences((current) => ({
      ...current,
      goals: current.goals.includes(goal) ? current.goals.filter((item) => item !== goal) : [...current.goals, goal]
    }));
  }

  function updateSoil<K extends keyof SoilProfile>(key: K, value: SoilProfile[K]) {
    setPreferences((current) => ({ ...current, soil: { ...current.soil, [key]: value } }));
  }

  function updateWeight(key: keyof GardenPreferences["weights"], value: number) {
    setPreferences((current) => ({ ...current, weights: { ...current.weights, [key]: value } }));
  }

  async function submitAuth() {
    try {
      const path = authMode === "register" ? "/api/auth/register" : "/api/auth/login";
      const body = authMode === "register" ? authForm : { email: authForm.email, password: authForm.password };
      const result = await api<Session>(path, { method: "POST", body });
      setSession(result);
      localStorage.setItem("gardenplanner-session", JSON.stringify(result));
      setStatus(`${authMode === "register" ? "Registered" : "Logged in"} as ${result.user.email}`);
      setScreen("workspace");
    } catch (error) {
      setStatus(error instanceof Error ? error.message : "Authentication failed");
    }
  }

  async function refreshSubscription(message = "Subscription refreshed.") {
    if (!session) return;
    try {
      const result = await api<{ tier: PlanTier; premiumEnabled: boolean }>("/api/subscription", {
        token: session.token
      });
      const updated = { ...session, user: { ...session.user, tier: result.tier } };
      setSession(updated);
      localStorage.setItem("gardenplanner-session", JSON.stringify(updated));
      setStatus(message);
    } catch (error) {
      setStatus(error instanceof Error ? error.message : "Subscription refresh failed");
    }
  }

  async function confirmCheckoutSession(checkoutSessionId: string) {
    if (!session) return;
    try {
      const result = await api<{ tier: PlanTier; premiumEnabled: boolean }>(`/api/billing/checkout-session/${encodeURIComponent(checkoutSessionId)}`, {
        token: session.token
      });
      const updated = { ...session, user: { ...session.user, tier: result.tier } };
      setSession(updated);
      localStorage.setItem("gardenplanner-session", JSON.stringify(updated));
      setStatus(result.premiumEnabled ? "Premium billing confirmed." : "Checkout confirmed. Subscription is still processing.");
    } catch (error) {
      setStatus(error instanceof Error ? error.message : "Checkout verification failed");
      await refreshSubscription("Subscription status checked.");
    }
  }

  async function simulateSubscription(nextTier: PlanTier) {
    if (!session) {
      setPreferences((current) => ({ ...current, tier: nextTier }));
      setStatus(`Previewing ${nextTier} planning locally`);
      return;
    }

    if (nextTier === "premium" && session.user.tier !== "premium") {
      try {
        const result = await api<{ url?: string; sessionId?: string }>("/api/billing/checkout", {
          method: "POST",
          token: session.token
        });
        if (result.url) {
          setStatus("Redirecting to secure Stripe Checkout...");
          window.location.href = result.url;
          return;
        }
        setStatus("Checkout is ready, but Stripe did not return a redirect URL.");
      } catch (error) {
        setStatus(error instanceof Error ? error.message : "Stripe Checkout failed");
      }
      return;
    }

    if (session.user.tier === "premium" && nextTier === "free") {
      try {
        const result = await api<{ url?: string }>("/api/billing/portal", {
          method: "POST",
          token: session.token
        });
        if (result.url) {
          setStatus("Opening secure billing portal...");
          window.location.href = result.url;
          return;
        }
      } catch {
        // Simulated Premium accounts in local development have no Stripe customer yet.
      }
    }

    try {
      const result = await api<{ tier: PlanTier; message: string }>("/api/subscription/simulate", {
        method: "POST",
        token: session.token,
        body: { tier: nextTier }
      });
      const updated = { ...session, user: { ...session.user, tier: result.tier } };
      setSession(updated);
      localStorage.setItem("gardenplanner-session", JSON.stringify(updated));
      setStatus(result.message);
    } catch (error) {
      setStatus(error instanceof Error ? error.message : "Subscription update failed");
    }
  }

  async function saveGarden() {
    if (!session) {
      setStatus("Create an account to save gardens.");
      return;
    }
    try {
      await api("/api/gardens", { method: "POST", token: session.token, body: gardenInput });
      setStatus("Garden saved with generated plan.");
    } catch (error) {
      setStatus(error instanceof Error ? error.message : "Save failed");
    }
  }

  async function downloadReport(type: "design" | "calendar") {
    if (!session || session.user.tier !== "premium") {
      setStatus("Premium account required for PDF reports.");
      return;
    }
    try {
      const response = await fetch(`${apiBase}/api/reports/${type}`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${session.token}`
        },
        body: JSON.stringify({ plan })
      });
      if (!response.ok) throw new Error((await response.json()).error?.message ?? "Report generation failed");
      const blob = await response.blob();
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = `${gardenName.replace(/[^a-z0-9]/gi, "-")}-${type}.pdf`;
      anchor.click();
      URL.revokeObjectURL(url);
      setStatus(`${type} report downloaded.`);
    } catch (error) {
      setStatus(error instanceof Error ? error.message : "Report generation failed");
    }
  }

  function resetSketch() {
    setFeatures(defaultFeatures);
    setBackgroundImage(undefined);
    setStatus("Sketch reset to starter property.");
  }

  if (screen === "landing") {
    return (
      <LandingPage
        climateZone={climate.zone}
        placementCount={plan.placements.length}
        plantCount={plantDatabaseStats.premium}
        onLogin={() => {
          setAuthMode("login");
          setScreen("auth");
        }}
        onCreate={() => {
          setAuthMode("register");
          setScreen("auth");
        }}
        onDemo={() => setScreen("workspace")}
      />
    );
  }

  if (screen === "auth") {
    return (
      <AuthPage
        authMode={authMode}
        setAuthMode={setAuthMode}
        authForm={authForm}
        setAuthForm={setAuthForm}
        submitAuth={submitAuth}
        status={status}
        onBack={() => setScreen("landing")}
        onDemo={() => setScreen("workspace")}
      />
    );
  }

  return (
    <main className="product-shell">
      <header className="suite-header">
        <button className="brand-lockup brand-button" onClick={() => setScreen("landing")}>
          <div className="brand-mark">
            <Leaf size={24} />
          </div>
          <div>
            <strong>GardenPlanner</strong>
            <span>Professional garden intelligence</span>
          </div>
        </button>

        <nav className="top-tabs" aria-label="GardenPlanner sections">
          {tabLabels.map(({ id, label, Icon }) => (
            <button key={id} className={tab === id ? "active" : ""} onClick={() => setTab(id)}>
              <Icon size={18} />
              {label}
            </button>
          ))}
        </nav>

        <div className="suite-actions">
          <span className={`tier-badge ${tier}`}>{tier === "premium" ? "Premium" : "Free"}</span>
          <button onClick={() => setScreen("landing")}>
            <Home size={17} />
            Home
          </button>
          <button onClick={saveGarden}>
            <Save size={17} />
            Save
          </button>
          <button className="primary-action" onClick={() => setTab("reports")}>
            <FileText size={17} />
            Reports
          </button>
        </div>
      </header>

      <section className="project-ribbon">
        <div className="project-title-block">
          <span className="eyebrow">Design workspace</span>
          <input className="title-input" value={gardenName} onChange={(event) => setGardenName(event.target.value)} />
          <div className="summary-strip">
            <span>Zone {climate.zone}</span>
            <span>{climate.growingSeasonDays} growing days</span>
            <span>{plan.placements.length} placement zones</span>
            <span>{tier === "premium" ? plantDatabaseStats.premium : plantDatabaseStats.free} plants available</span>
          </div>
        </div>

        <div className="workspace-status-card">
          <div>
            <span className="eyebrow">Workspace</span>
            <strong>{session ? session.user.email : "Demo session"}</strong>
            <small>{tier === "premium" ? "Premium planning unlocked" : "Free tier with one active garden"}</small>
          </div>
          <div className="workspace-status-actions">
            {!session && (
              <button
                onClick={() => {
                  setAuthMode("register");
                  setScreen("auth");
                }}
              >
                Create account
              </button>
            )}
            <button onClick={() => simulateSubscription(tier === "premium" ? "free" : "premium")}>
              {session ? (tier === "premium" ? "Manage billing" : "Upgrade") : tier === "premium" ? "Use free" : "Preview premium"}
            </button>
          </div>
        </div>
      </section>

      <section className="page-shell">
        {tab === "property" && (
          <div className="studio-grid">
            <aside className="studio-panel setup-panel">
              <div className="panel-heading">
                <Settings2 size={18} />
                <h2>Site Profile</h2>
              </div>
              <div className="control-grid">
                <label>
                  City or ZIP
                  <input value={location} onChange={(event) => setLocation(event.target.value)} />
                </label>
                <label>
                  Width meters
                  <input type="number" value={widthMeters} min={6} onChange={(event) => setWidthMeters(Number(event.target.value))} />
                </label>
                <label>
                  Height meters
                  <input type="number" value={heightMeters} min={6} onChange={(event) => setHeightMeters(Number(event.target.value))} />
                </label>
              </div>

              <div className="panel-heading">
                <Sprout size={18} />
                <h2>Goals</h2>
              </div>
              <div className="chip-grid">
                {goals.map((goal) => (
                  <button key={goal.id} className={preferences.goals.includes(goal.id) ? "selected" : ""} onClick={() => toggleGoal(goal.id)}>
                    {goal.label}
                  </button>
                ))}
              </div>

              <div className="panel-heading">
                <Waves size={18} />
                <h2>Soil</h2>
              </div>
              <div className="control-grid">
                <label>
                  pH
                  <input type="number" step="0.1" value={preferences.soil.ph} onChange={(event) => updateSoil("ph", Number(event.target.value))} />
                </label>
                <label>
                  Organic matter %
                  <input
                    type="number"
                    step="0.1"
                    value={preferences.soil.organicMatter}
                    onChange={(event) => updateSoil("organicMatter", Number(event.target.value))}
                  />
                </label>
                <label>
                  Texture
                  <select value={preferences.soil.texture} onChange={(event) => updateSoil("texture", event.target.value as SoilProfile["texture"])}>
                    <option value="loam">Loam</option>
                    <option value="sand">Sand</option>
                    <option value="clay">Clay</option>
                    <option value="silt">Silt</option>
                  </select>
                </label>
                <label>
                  Drainage
                  <select value={preferences.soil.drainage} onChange={(event) => updateSoil("drainage", event.target.value as SoilProfile["drainage"])}>
                    <option value="well-drained">Well drained</option>
                    <option value="average">Average</option>
                    <option value="poor">Poor</option>
                  </select>
                </label>
              </div>

              <div className="premium-weights">
                <div className="panel-heading compact">
                  <Trees size={18} />
                  <h2>Priorities</h2>
                </div>
                {Object.entries(preferences.weights).map(([key, value]) => (
                  <label key={key}>
                    {priorityLabel(key)}
                    <input type="range" min={1} max={10} value={value} onChange={(event) => updateWeight(key as keyof GardenPreferences["weights"], Number(event.target.value))} />
                  </label>
                ))}
              </div>
            </aside>

            <section className="canvas-studio">
              <div className="studio-titlebar">
                <div>
                  <span className="eyebrow">Property Studio</span>
                  <h1>Aerial Site Plan</h1>
                </div>
                <div className="status-pill">{status}</div>
              </div>
              <SketchToolbar
                tool={tool}
                setTool={setTool}
                featureType={featureType}
                setFeatureType={setFeatureType}
                onUpload={setBackgroundImage}
                onReset={resetSketch}
                onFinishPolygon={() => undefined}
              />
              <PropertyCanvas
                features={features}
                setFeatures={setFeatures}
                tool={tool}
                featureType={featureType}
                backgroundImage={backgroundImage}
                compassDegrees={preferences.compassDegrees}
              />
            </section>

            <aside className="studio-panel inspector-panel">
              <CompassCard
                compassDegrees={preferences.compassDegrees}
                onChange={(value) => setPreferences((current) => ({ ...current, compassDegrees: value }))}
              />
              <FeaturePalette featureType={featureType} setFeatureType={setFeatureType} />
              <LayerPanel features={features} />
              {tier === "free" && (
                <div className="ad-slot">
                  <span>Sponsored</span>
                  <strong>GrowBox seed kits</strong>
                  <small>Starter vegetables matched to zone {climate.zone}</small>
                </div>
              )}
            </aside>
          </div>
        )}

        {tab === "plan" && (
          <div className="analysis-grid">
            <section className="canvas-studio plan-canvas">
              <div className="studio-titlebar">
                <div>
                  <span className="eyebrow">Optimized Plan</span>
                  <h1>Recommended Layout</h1>
                </div>
                <div className="status-pill">{plan.placements.length} zones</div>
              </div>
              <PropertyCanvas
                features={features}
                setFeatures={setFeatures}
                tool="select"
                featureType={featureType}
                backgroundImage={backgroundImage}
                compassDegrees={preferences.compassDegrees}
                placements={plan.placements}
                onSelectPlacement={setSelectedPlacementId}
                selectedPlacementId={selectedPlacement?.id}
              />
            </section>
            <section className="studio-panel detail-panel">
              <div className="score-grid">
                <Metric label="Total" value={plan.score.totalScore} />
                <Metric label="Yield" value={plan.score.yieldScore} />
                <Metric label="Pollinator" value={plan.score.pollinatorScore} />
                <Metric label="Biodiversity" value={plan.score.biodiversityScore} />
              </div>
              {selectedPlacement && selectedPlant && (
                <article className="plant-detail">
                  <div className="plant-heading">
                    <div className="plant-icon">
                      <Flower2 size={22} />
                    </div>
                    <div>
                      <h2>{selectedPlacement.plantName}</h2>
                      <p>{selectedPlant.scientificName}</p>
                    </div>
                  </div>
                  <dl>
                    <div>
                      <dt>Quantity</dt>
                      <dd>{selectedPlacement.quantity}</dd>
                    </div>
                    <div>
                      <dt>Sun</dt>
                      <dd>{selectedPlacement.sunExposure.replace("-", " ")}</dd>
                    </div>
                    <div>
                      <dt>Water</dt>
                      <dd>{selectedPlant.waterRequirement}</dd>
                    </div>
                    <div>
                      <dt>Zones</dt>
                      <dd>{selectedPlant.hardinessZones.join("-")}</dd>
                    </div>
                  </dl>
                  <h3>Why here</h3>
                  <ul className="plain-list">
                    {selectedPlacement.rationale.map((line) => (
                      <li key={line}>{line}</li>
                    ))}
                  </ul>
                  <h3>Companions</h3>
                  <ul className="plain-list">
                    {selectedPlacement.companionNotes.map((line) => (
                      <li key={line}>{line}</li>
                    ))}
                  </ul>
                  <p className="care-note">{selectedPlacement.careSummary}</p>
                </article>
              )}
              <div className="explanation-block">
                {plan.explanations.map((line) => (
                  <p key={line}>{line}</p>
                ))}
              </div>
            </section>
          </div>
        )}

        {tab === "calendar" && (
          <section className="content-panel">
            <div className="section-heading">
              <div>
                <span className="eyebrow">Schedule</span>
                <h1>Planting Calendar</h1>
                <p>Frost-adjusted schedule for {climate.location}</p>
              </div>
              <CalendarDays size={28} />
            </div>
            <div className="calendar-table">
              <div className="calendar-row header">
                <span>Plant</span>
                <span>Start</span>
                <span>Outdoor</span>
                <span>Transplant</span>
                <span>Harvest</span>
              </div>
              {plan.calendar.map((item) => (
                <div className="calendar-row" key={item.plantId}>
                  <strong>{item.plantName}</strong>
                  <span>{item.seedStartDate ?? item.indoorSowDate ?? "Perennial"}</span>
                  <span>{item.outdoorSowDate ?? "n/a"}</span>
                  <span>{item.transplantDate ?? "n/a"}</span>
                  <span>{item.harvestStart ? `${item.harvestStart} to ${item.harvestEnd}` : item.bloomStart ? `${item.bloomStart} bloom` : "n/a"}</span>
                </div>
              ))}
            </div>
          </section>
        )}

        {tab === "climate" && (
          <section className="content-panel climate-panel">
            <div className="section-heading">
              <div>
                <span className="eyebrow">Climate Intelligence</span>
                <h1>Climate Dashboard</h1>
                <p>{climate.source}</p>
              </div>
              <CloudSun size={30} />
            </div>
            <div className="climate-cards">
              <Metric label="USDA zone" value={climate.zone} />
              <Metric label="Last frost" value={climate.lastFrost.slice(5)} />
              <Metric label="First frost" value={climate.firstFrost.slice(5)} />
              <Metric label="Season days" value={climate.growingSeasonDays} />
              <Metric label="Heat risk" value={climate.heatRisk} />
              <Metric label="Drought risk" value={climate.droughtRisk} />
            </div>
            <ClimateBars label="Average temperature C" values={climate.monthlyAverageTempsC} color="#bb6d42" />
            <ClimateBars label="Rainfall mm" values={climate.monthlyRainfallMm} color="#3b82a6" />
            <ClimateBars label="Sunlight hours" values={climate.monthlySunlightHours} color="#b8962e" />
            {tier !== "premium" ? (
              <div className="locked-band">
                <Lock size={18} />
                Premium adds historical trend overlays, heat maps, microclimate risk assessments, and report export.
              </div>
            ) : (
              <div className="risk-grid">
                <div>
                  <h3>Heat risk assessment</h3>
                  <p>High-afternoon-exposure slots receive extra water and shade penalties for cool-season crops.</p>
                </div>
                <div>
                  <h3>Water risk assessment</h3>
                  <p>Drought-sensitive placements are balanced with low-water herbs, native flowers, and mulch estimates.</p>
                </div>
              </div>
            )}
          </section>
        )}

        {tab === "reports" && (
          <div className="reports-grid">
            <section className="content-panel">
              <div className="section-heading">
                <div>
                  <span className="eyebrow">Client-ready output</span>
                  <h1>Professional Reports</h1>
                  <p>Printable design, calendar, and shopping outputs</p>
                </div>
                <FileText size={30} />
              </div>
              <div className="report-actions">
                <button onClick={() => downloadReport("design")} disabled={tier !== "premium"}>
                  <Download size={18} />
                  Design PDF
                </button>
                <button onClick={() => downloadReport("calendar")} disabled={tier !== "premium"}>
                  <Download size={18} />
                  Calendar PDF
                </button>
              </div>
              {tier !== "premium" && (
                <div className="locked-band">
                  <Lock size={18} />
                  Reports are Premium-only. The free tier keeps sketching, climate lookup, vegetable planning, and a basic calendar.
                </div>
              )}
              <div className="report-preview">
                <h2>Design report includes</h2>
                <p>Property overview, selected goals, optimized map, plant list, and explainable placement rationale.</p>
                <h2>Calendar report includes</h2>
                <p>Seed starting, sowing, transplant, bloom, harvest, and maintenance timing by plant.</p>
              </div>
            </section>
            <section className="content-panel">
              <div className="section-heading compact">
                <div>
                  <span className="eyebrow">Procurement</span>
                  <h1>Shopping List</h1>
                  <p>Estimated material quantities</p>
                </div>
                <ShoppingCart size={26} />
              </div>
              <div className="shopping-list">
                {plan.shoppingList.map((item) => (
                  <div key={`${item.category}-${item.label}`} className="shopping-item">
                    <span>{item.label}</span>
                    <strong>
                      {item.quantity} {item.unit}
                    </strong>
                    <em>${item.estimatedCostUsd.toFixed(2)}</em>
                  </div>
                ))}
              </div>
            </section>
          </div>
        )}
      </section>
    </main>
  );
}

function LandingPage({
  climateZone,
  placementCount,
  plantCount,
  onLogin,
  onCreate,
  onDemo
}: {
  climateZone: string;
  placementCount: number;
  plantCount: number;
  onLogin: () => void;
  onCreate: () => void;
  onDemo: () => void;
}) {
  return (
    <main className="marketing-shell">
      <header className="marketing-nav">
        <div className="brand-lockup">
          <div className="brand-mark">
            <Leaf size={24} />
          </div>
          <div>
            <strong>GardenPlanner</strong>
            <span>Spatial intelligence for living landscapes</span>
          </div>
        </div>
        <nav aria-label="Product overview">
          <a href="#engine">Engine</a>
          <a href="#workflow">Workflow</a>
          <a href="#reports">Reports</a>
        </nav>
        <div className="marketing-actions">
          <button onClick={onLogin}>Login</button>
          <button className="premium-cta" onClick={onCreate}>
            Create account
          </button>
        </div>
      </header>

      <section className="hero-section">
        <div className="hero-copy">
          <span className="hero-kicker">Garden planning, engineered</span>
          <h1>Design a property-scale garden with climate, geometry, and optimization working together.</h1>
          <p>
            GardenPlanner turns rough site sketches into explainable planting plans using a structured plant database,
            geospatial reasoning, seasonal calendars, and deterministic layout optimization.
          </p>
          <div className="hero-actions">
            <button className="hero-primary" onClick={onCreate}>
              Create account
            </button>
            <button className="hero-secondary" onClick={onDemo}>
              Launch demo workspace
            </button>
          </div>
          <div className="signal-row">
            <span>USDA zone {climateZone}</span>
            <span>{placementCount} optimized zones</span>
            <span>{plantCount}+ plants</span>
          </div>
        </div>

        <div className="product-visual" aria-label="GardenPlanner product preview">
          <div className="visual-topbar">
            <span />
            <span />
            <span />
            <strong>Optimization Console</strong>
          </div>
          <div className="visual-map">
            <div className="visual-house">House</div>
            <div className="visual-bed bed-one">Kitchen bed</div>
            <div className="visual-bed bed-two">Pollinator border</div>
            <div className="visual-tree">Tree</div>
            {Array.from({ length: 22 }).map((_, index) => (
              <i key={index} style={{ left: `${18 + (index % 8) * 8}%`, top: `${48 + Math.floor(index / 8) * 13}%` }} />
            ))}
            <div className="visual-compass">N</div>
          </div>
          <div className="visual-metrics">
            <div>
              <span>Total score</span>
              <strong>1154.7</strong>
            </div>
            <div>
              <span>Pollinator</span>
              <strong>143.8</strong>
            </div>
            <div>
              <span>Water risk</span>
              <strong>Medium</strong>
            </div>
          </div>
        </div>
      </section>

      <section className="capability-band" id="engine">
        <article>
          <Compass size={24} />
          <h2>Spatial reasoning</h2>
          <p>Compass orientation, shade features, beds, paths, structures, and usable geometry shape every recommendation.</p>
        </article>
        <article>
          <CloudSun size={24} />
          <h2>Climate intelligence</h2>
          <p>Zone, frost dates, monthly temperatures, rainfall, sunlight, heat risk, and drought risk guide viable planting windows.</p>
        </article>
        <article>
          <Sprout size={24} />
          <h2>Optimization engine</h2>
          <p>Yield, biodiversity, companion planting, seasonal coverage, maintenance, water, and disease risk are scored together.</p>
        </article>
      </section>

      <section className="workflow-section" id="workflow">
        <div>
          <span className="hero-kicker">From sketch to plan</span>
          <h2>A complete professional workflow, not a simple garden suggestion.</h2>
        </div>
        <div className="workflow-grid">
          <div>
            <strong>01</strong>
            <h3>Draw or upload the property</h3>
            <p>Mark structures, lawns, beds, trees, water, shade, paths, and fences in an interactive studio.</p>
          </div>
          <div>
            <strong>02</strong>
            <h3>Set climate and goals</h3>
            <p>Food production, native planting, privacy, water efficiency, harvest timing, and maintenance priorities tune the engine.</p>
          </div>
          <div>
            <strong>03</strong>
            <h3>Generate an explainable plan</h3>
            <p>Every plant placement includes fit rationale, companions, care notes, calendar timing, and shopping quantities.</p>
          </div>
        </div>
      </section>

      <section className="report-section" id="reports">
        <div>
          <span className="hero-kicker">Premium outputs</span>
          <h2>Client-ready reports for design, planting, and purchasing.</h2>
          <p>Export printable garden design reports, planting calendars, and shopping lists with quantified materials and rationale.</p>
        </div>
        <button className="premium-cta" onClick={onCreate}>
          Start planning
        </button>
      </section>
    </main>
  );
}

function AuthPage({
  authMode,
  setAuthMode,
  authForm,
  setAuthForm,
  submitAuth,
  status,
  onBack,
  onDemo
}: {
  authMode: "login" | "register";
  setAuthMode: (mode: "login" | "register") => void;
  authForm: { name: string; email: string; password: string };
  setAuthForm: (form: { name: string; email: string; password: string }) => void;
  submitAuth: () => void;
  status: string;
  onBack: () => void;
  onDemo: () => void;
}) {
  return (
    <main className="auth-shell">
      <button className="auth-brand" onClick={onBack}>
        <span className="brand-mark">
          <Leaf size={24} />
        </span>
        <span>
          <strong>GardenPlanner</strong>
          <small>Return to overview</small>
        </span>
      </button>

      <section className="auth-panel">
        <div className="auth-copy">
          <span className="hero-kicker">Secure workspace</span>
          <h1>{authMode === "register" ? "Create your GardenPlanner account." : "Login to GardenPlanner."}</h1>
          <p>Access the sketch studio, optimization engine, climate dashboard, planting calendar, and professional reports.</p>
        </div>

        <div className="auth-card">
          <div className="segmented">
            <button className={authMode === "register" ? "active" : ""} onClick={() => setAuthMode("register")}>
              Create account
            </button>
            <button className={authMode === "login" ? "active" : ""} onClick={() => setAuthMode("login")}>
              Login
            </button>
          </div>
          {authMode === "register" && (
            <label>
              Name
              <input value={authForm.name} onChange={(event) => setAuthForm({ ...authForm, name: event.target.value })} />
            </label>
          )}
          <label>
            Email
            <input value={authForm.email} onChange={(event) => setAuthForm({ ...authForm, email: event.target.value })} />
          </label>
          <label>
            Password
            <input type="password" value={authForm.password} onChange={(event) => setAuthForm({ ...authForm, password: event.target.value })} />
          </label>
          <button className="hero-primary" onClick={submitAuth}>
            {authMode === "register" ? "Create account" : "Login"}
          </button>
          <button className="hero-secondary" onClick={onDemo}>
            Continue with demo workspace
          </button>
          <p className="auth-status">{status}</p>
        </div>
      </section>
    </main>
  );
}

function SketchToolbar({
  tool,
  setTool,
  featureType,
  setFeatureType,
  onUpload,
  onReset
}: {
  tool: Tool;
  setTool: (tool: Tool) => void;
  featureType: FeatureType;
  setFeatureType: (type: FeatureType) => void;
  onUpload: (dataUrl: string) => void;
  onReset: () => void;
  onFinishPolygon: () => void;
}) {
  function upload(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => onUpload(String(reader.result));
    reader.readAsDataURL(file);
  }

  return (
    <div className="sketch-toolbar">
      <div className="icon-group">
        <button title="Select" className={tool === "select" ? "active" : ""} onClick={() => setTool("select")}>
          <MousePointer2 size={18} />
        </button>
        <button title="Rectangle" className={tool === "rectangle" ? "active" : ""} onClick={() => setTool("rectangle")}>
          <Square size={18} />
        </button>
        <button title="Polygon" className={tool === "polygon" ? "active" : ""} onClick={() => setTool("polygon")}>
          <Pentagon size={18} />
        </button>
        <button title="Circle" className={tool === "circle" ? "active" : ""} onClick={() => setTool("circle")}>
          <Circle size={18} />
        </button>
        <button title="Freehand" className={tool === "freehand" ? "active" : ""} onClick={() => setTool("freehand")}>
          <PenLine size={18} />
        </button>
      </div>
      <select value={featureType} onChange={(event) => setFeatureType(event.target.value as FeatureType)}>
        {featureOptions.map((option) => (
          <option value={option.type} key={option.type}>
            {option.label}
          </option>
        ))}
      </select>
      <label className="upload-button">
        <Upload size={17} />
        <input type="file" accept="image/png,image/jpg,image/jpeg" onChange={upload} />
      </label>
      <button title="Reset" onClick={onReset}>
        <RotateCcw size={17} />
      </button>
    </div>
  );
}

function CompassCard({ compassDegrees, onChange }: { compassDegrees: number; onChange: (degrees: number) => void }) {
  return (
    <section className="orientation-card">
      <div className="panel-heading">
        <Compass size={18} />
        <h2>Orientation</h2>
      </div>
      <div className="orientation-body">
        <div className="compass-dial" aria-hidden="true">
          <span className="dial-n">N</span>
          <span className="dial-e">E</span>
          <span className="dial-s">S</span>
          <span className="dial-w">W</span>
          <div className="compass-needle" style={{ transform: `rotate(${compassDegrees}deg)` }} />
        </div>
        <strong>{compassDegrees} deg</strong>
      </div>
      <label>
        North rotation
        <input type="range" min={0} max={359} value={compassDegrees} onChange={(event) => onChange(Number(event.target.value))} />
      </label>
    </section>
  );
}

function FeaturePalette({ featureType, setFeatureType }: { featureType: FeatureType; setFeatureType: (type: FeatureType) => void }) {
  return (
    <section className="feature-palette">
      <div className="panel-heading">
        <Square size={18} />
        <h2>Region Type</h2>
      </div>
      <div className="palette-grid">
        {featureOptions.map((option) => (
          <button key={option.type} className={featureType === option.type ? "active" : ""} onClick={() => setFeatureType(option.type)}>
            <span className="swatch" style={{ backgroundColor: option.color }} />
            {option.label}
          </button>
        ))}
      </div>
    </section>
  );
}

function LayerPanel({ features }: { features: PropertyFeature[] }) {
  return (
    <section className="layer-panel">
      <div className="panel-heading">
        <Map size={18} />
        <h2>Site Layers</h2>
      </div>
      <div className="layer-list">
        {features
          .filter((feature) => feature.type !== "property")
          .map((feature) => {
            const option = featureOptions.find((item) => item.type === feature.type);
            return (
              <div className="layer-row" key={feature.id}>
                <span className="swatch" style={{ backgroundColor: option?.color ?? "#6a7a66" }} />
                <div>
                  <strong>{feature.label}</strong>
                  <small>{feature.type.replace("-", " ")}</small>
                </div>
                <em>{feature.shape}</em>
              </div>
            );
          })}
      </div>
    </section>
  );
}

function PropertyCanvas({
  features,
  setFeatures,
  tool,
  featureType,
  backgroundImage,
  compassDegrees,
  placements,
  selectedPlacementId,
  onSelectPlacement
}: {
  features: PropertyFeature[];
  setFeatures: (features: PropertyFeature[]) => void;
  tool: Tool;
  featureType: FeatureType;
  backgroundImage?: string;
  compassDegrees: number;
  placements?: PlantPlacement[];
  selectedPlacementId?: string;
  onSelectPlacement?: (id: string) => void;
}) {
  const ref = useRef<SVGSVGElement | null>(null);
  const [draft, setDraft] = useState<{ shape: ShapeKind; points: Point[]; radius?: number } | undefined>();
  const [polygonPoints, setPolygonPoints] = useState<Point[]>([]);

  function toPoint(event: PointerEvent<SVGSVGElement>): Point {
    const rect = ref.current!.getBoundingClientRect();
    return {
      x: clamp(((event.clientX - rect.left) / rect.width) * 100, 0, 100),
      y: clamp(((event.clientY - rect.top) / rect.height) * 100, 0, 100)
    };
  }

  function addFeature(shape: ShapeKind, points: Point[], radius?: number) {
    const meta = featureOptions.find((option) => option.type === featureType);
    const next: PropertyFeature = {
      id: `${featureType}-${Date.now()}`,
      type: featureType,
      label: meta?.label ?? featureType,
      shape,
      points,
      radius,
      heightCm: featureType === "tree" ? 520 : featureType === "house" || featureType === "structure" ? 420 : undefined
    };
    setFeatures([...features, next]);
  }

  function pointerDown(event: PointerEvent<SVGSVGElement>) {
    if (placements || tool === "select") return;
    const point = toPoint(event);
    if (tool === "polygon") {
      setPolygonPoints((current) => [...current, point]);
      return;
    }
    setDraft({ shape: tool, points: [point, point], radius: 1 });
  }

  function pointerMove(event: PointerEvent<SVGSVGElement>) {
    if (!draft || placements) return;
    const point = toPoint(event);
    if (draft.shape === "freehand") {
      setDraft({ ...draft, points: [...draft.points, point] });
    } else if (draft.shape === "circle") {
      const radius = Math.hypot(point.x - draft.points[0].x, point.y - draft.points[0].y);
      setDraft({ ...draft, points: [draft.points[0]], radius });
    } else {
      setDraft({ ...draft, points: [draft.points[0], point] });
    }
  }

  function pointerUp() {
    if (!draft || placements) return;
    if (draft.shape === "freehand" && draft.points.length > 2) addFeature("freehand", draft.points);
    if (draft.shape === "rectangle" && draft.points.length === 2) addFeature("rectangle", draft.points);
    if (draft.shape === "circle" && draft.points[0]) addFeature("circle", [draft.points[0]], Math.max(2, draft.radius ?? 2));
    setDraft(undefined);
  }

  function finishPolygon() {
    if (polygonPoints.length >= 3) addFeature("polygon", polygonPoints);
    setPolygonPoints([]);
  }

  const visibleDraft = draft ? [{ ...draft, id: "draft", type: featureType, label: "Draft" } as PropertyFeature] : [];

  return (
    <div className="canvas-wrap">
      {tool === "polygon" && !placements && (
        <button className="finish-polygon" onClick={finishPolygon} disabled={polygonPoints.length < 3}>
          <ScanLine size={16} />
          Finish polygon
        </button>
      )}
      <div className="canvas-compass" aria-label={`North rotated ${compassDegrees} degrees`}>
        <div className="mini-compass">
          <span>N</span>
          <div className="mini-needle" style={{ transform: `rotate(${compassDegrees}deg)` }} />
        </div>
        <strong>{compassDegrees} deg</strong>
      </div>
      <svg
        ref={ref}
        viewBox="0 0 100 100"
        className="property-canvas"
        onPointerDown={pointerDown}
        onPointerMove={pointerMove}
        onPointerUp={pointerUp}
        onPointerLeave={pointerUp}
      >
        <defs>
          <pattern id="grid" width="5" height="5" patternUnits="userSpaceOnUse">
            <path d="M 5 0 L 0 0 0 5" fill="none" stroke="rgba(47,75,64,.13)" strokeWidth="0.35" />
          </pattern>
        </defs>
        <rect width="100" height="100" fill="#eef2ea" />
        {backgroundImage && <image href={backgroundImage} x="0" y="0" width="100" height="100" preserveAspectRatio="xMidYMid slice" opacity="0.55" />}
        <rect width="100" height="100" fill="url(#grid)" />
        {features.map((feature) => (
          <FeatureShape feature={feature} key={feature.id} />
        ))}
        {visibleDraft.map((feature) => (
          <FeatureShape feature={feature} key={feature.id} draft />
        ))}
        {polygonPoints.length > 0 && (
          <polyline points={polygonPoints.map((point) => `${point.x},${point.y}`).join(" ")} fill="none" stroke="#d48245" strokeWidth="1.2" strokeDasharray="2 1" />
        )}
        {placements?.map((placement) => (
          <g key={placement.id} onClick={() => onSelectPlacement?.(placement.id)} className="placement-dot">
            <title>{placement.plantName}</title>
            <circle
              cx={placement.x}
              cy={placement.y}
              r={selectedPlacementId === placement.id ? 2.5 : 1.9}
              fill={plantColor(placement.plantName)}
              stroke={selectedPlacementId === placement.id ? "#111f1a" : "#ffffff"}
              strokeWidth="0.7"
            />
            {selectedPlacementId === placement.id && (
              <text x={placement.x + 2.4} y={placement.y + 0.8}>
                {placement.plantName}
              </text>
            )}
          </g>
        ))}
      </svg>
    </div>
  );
}

function FeatureShape({ feature, draft = false }: { feature: PropertyFeature; draft?: boolean }) {
  const meta = featureOptions.find((option) => option.type === feature.type);
  const color = meta?.color ?? "#6a7a66";
  const opacity = feature.type === "property" ? 0.05 : draft ? 0.28 : 0.38;
  const stroke = feature.type === "property" ? "#506657" : color;

  if (feature.shape === "circle" && feature.points[0]) {
    return (
      <g>
        <circle cx={feature.points[0].x} cy={feature.points[0].y} r={feature.radius ?? 6} fill={color} opacity={opacity} stroke={stroke} strokeWidth="0.7" />
        <FeatureLabel feature={feature} />
      </g>
    );
  }

  if (feature.shape === "rectangle" && feature.points.length >= 2) {
    const [a, b] = feature.points;
    return (
      <g>
        <rect x={Math.min(a.x, b.x)} y={Math.min(a.y, b.y)} width={Math.abs(b.x - a.x)} height={Math.abs(b.y - a.y)} fill={color} opacity={opacity} stroke={stroke} strokeWidth="0.7" />
        <FeatureLabel feature={feature} />
      </g>
    );
  }

  const points = feature.points.map((point) => `${point.x},${point.y}`).join(" ");
  return (
    <g>
      <polygon points={points} fill={color} opacity={opacity} stroke={stroke} strokeWidth="0.7" />
      <FeatureLabel feature={feature} />
    </g>
  );
}

function FeatureLabel({ feature }: { feature: PropertyFeature }) {
  if (feature.type === "property") return null;
  const center = centerOf(feature);
  return (
    <text className="feature-label" x={center.x} y={center.y}>
      {featureIcon(feature.type)} {feature.label}
    </text>
  );
}

function Metric({ label, value }: { label: string; value: string | number }) {
  return (
    <div className="metric">
      <span>{label}</span>
      <strong>{value}</strong>
    </div>
  );
}

function ClimateBars({ label, values, color }: { label: string; values: number[]; color: string }) {
  const max = Math.max(...values);
  return (
    <div className="chart-block">
      <h2>{label}</h2>
      <div className="bar-chart">
        {values.map((value, index) => (
          <div className="bar-column" key={`${label}-${index}`}>
            <span style={{ height: `${Math.max(8, (value / max) * 100)}%`, backgroundColor: color }} />
            <small>{monthLabel(index)}</small>
          </div>
        ))}
      </div>
    </div>
  );
}

async function api<T>(path: string, options: { method?: string; body?: unknown; token?: string } = {}): Promise<T> {
  const response = await fetch(`${apiBase}${path}`, {
    method: options.method ?? "GET",
    headers: {
      "Content-Type": "application/json",
      ...(options.token ? { Authorization: `Bearer ${options.token}` } : {})
    },
    body: options.body ? JSON.stringify(options.body) : undefined
  });
  const payload = await response.json();
  if (!response.ok) throw new Error(payload.error?.message ?? "Request failed");
  return payload.data as T;
}

function centerOf(feature: PropertyFeature): Point {
  if (feature.shape === "circle" && feature.points[0]) return feature.points[0];
  if (feature.shape === "rectangle" && feature.points.length >= 2) {
    return { x: (feature.points[0].x + feature.points[1].x) / 2, y: (feature.points[0].y + feature.points[1].y) / 2 };
  }
  const sum = feature.points.reduce((acc, point) => ({ x: acc.x + point.x, y: acc.y + point.y }), { x: 0, y: 0 });
  return { x: sum.x / feature.points.length, y: sum.y / feature.points.length };
}

function rotate(point: Point, center: Point, degrees: number): Point {
  const radians = (degrees * Math.PI) / 180;
  const cos = Math.cos(radians);
  const sin = Math.sin(radians);
  const dx = point.x - center.x;
  const dy = point.y - center.y;
  return { x: center.x + dx * cos - dy * sin, y: center.y + dx * sin + dy * cos };
}

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

function priorityLabel(key: string): string {
  return key
    .replace(/([A-Z])/g, " $1")
    .replace(/^./, (letter) => letter.toUpperCase())
    .replace("Cost Efficiency", "Cost")
    .replace("Water Efficiency", "Water")
    .replace("Ease Of Maintenance", "Ease");
}

function plantColor(name: string) {
  const lower = name.toLowerCase();
  if (lower.match(/tomato|pepper|berry|apple|pear|peach|plum|fig|melon|squash|pumpkin/)) return "#c2513e";
  if (lower.match(/lavender|salvia|zinnia|aster|iris|phlox|peony/)) return "#7a68a6";
  if (lower.match(/thyme|basil|sage|mint|oregano|dill|parsley/)) return "#3f8552";
  if (lower.match(/sunflower|marigold|calendula|goldenrod/)) return "#d3a433";
  return "#4f8f52";
}

function featureIcon(type: FeatureType) {
  if (type === "house" || type === "structure") return "H";
  if (type === "water") return "~";
  if (type === "tree") return "T";
  if (type === "path") return ".";
  if (type === "fence") return "|";
  return "";
}

function monthLabel(index: number) {
  return ["J", "F", "M", "A", "M", "J", "J", "A", "S", "O", "N", "D"][index];
}
