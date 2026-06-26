CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

DO $$
BEGIN
  CREATE TYPE plan_tier AS ENUM ('free', 'premium');
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

DO $$
BEGIN
  CREATE TYPE subscription_status AS ENUM ('trialing', 'active', 'past_due', 'canceled', 'incomplete');
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

DO $$
BEGIN
  CREATE TYPE report_type AS ENUM ('design', 'calendar', 'shopping');
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

DO $$
BEGIN
  CREATE TYPE report_status AS ENUM ('queued', 'rendering', 'ready', 'failed');
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

CREATE TABLE IF NOT EXISTS users (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  email TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  password_hash TEXT NOT NULL,
  tier plan_tier NOT NULL DEFAULT 'free',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS password_reset_tokens (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  token_hash TEXT NOT NULL UNIQUE,
  expires_at TIMESTAMPTZ NOT NULL,
  used_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS subscriptions (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  tier plan_tier NOT NULL,
  status subscription_status NOT NULL,
  provider TEXT NOT NULL DEFAULT 'stripe',
  provider_customer_id TEXT,
  provider_subscription_id TEXT UNIQUE,
  current_period_start TIMESTAMPTZ,
  current_period_end TIMESTAMPTZ,
  cancel_at_period_end BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS gardens (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  location TEXT NOT NULL,
  active BOOLEAN NOT NULL DEFAULT true,
  width_meters NUMERIC(8,2) NOT NULL,
  height_meters NUMERIC(8,2) NOT NULL,
  climate JSONB NOT NULL,
  preferences JSONB NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_gardens_active_user
  ON gardens(user_id, active);

CREATE TABLE IF NOT EXISTS property_features (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  garden_id UUID NOT NULL REFERENCES gardens(id) ON DELETE CASCADE,
  feature_key TEXT NOT NULL,
  feature_type TEXT NOT NULL,
  label TEXT NOT NULL,
  shape TEXT NOT NULL,
  points JSONB NOT NULL,
  radius NUMERIC(8,2),
  height_cm NUMERIC(8,2),
  existing_plant_ids TEXT[] NOT NULL DEFAULT '{}',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS plant_catalog (
  id TEXT PRIMARY KEY,
  access plan_tier NOT NULL,
  name TEXT NOT NULL,
  scientific_name TEXT NOT NULL,
  category TEXT NOT NULL,
  data JSONB NOT NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS generated_plans (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  garden_id UUID NOT NULL REFERENCES gardens(id) ON DELETE CASCADE,
  engine_version TEXT NOT NULL,
  score JSONB NOT NULL,
  explanations JSONB NOT NULL,
  plan JSONB NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS plant_placements (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  plan_id UUID NOT NULL REFERENCES generated_plans(id) ON DELETE CASCADE,
  plant_id TEXT NOT NULL,
  bed_id TEXT NOT NULL,
  quantity INTEGER NOT NULL,
  x NUMERIC(8,3) NOT NULL,
  y NUMERIC(8,3) NOT NULL,
  score NUMERIC(10,3) NOT NULL,
  rationale JSONB NOT NULL
);

CREATE TABLE IF NOT EXISTS planting_calendar_items (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  plan_id UUID NOT NULL REFERENCES generated_plans(id) ON DELETE CASCADE,
  plant_id TEXT NOT NULL,
  seed_start_date DATE,
  indoor_sow_date DATE,
  outdoor_sow_date DATE,
  transplant_date DATE,
  harvest_start DATE,
  harvest_end DATE,
  bloom_start DATE,
  bloom_end DATE,
  notes TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS report_jobs (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  garden_id UUID NOT NULL REFERENCES gardens(id) ON DELETE CASCADE,
  plan_id UUID REFERENCES generated_plans(id) ON DELETE SET NULL,
  type report_type NOT NULL,
  status report_status NOT NULL DEFAULT 'queued',
  storage_url TEXT,
  error_message TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS audit_events (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID REFERENCES users(id) ON DELETE SET NULL,
  event_name TEXT NOT NULL,
  metadata JSONB NOT NULL DEFAULT '{}',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_gardens_user_id ON gardens(user_id);
CREATE INDEX IF NOT EXISTS idx_subscriptions_customer_id ON subscriptions(provider_customer_id);
CREATE INDEX IF NOT EXISTS idx_property_features_garden_id ON property_features(garden_id);
CREATE INDEX IF NOT EXISTS idx_generated_plans_garden_id ON generated_plans(garden_id);
CREATE INDEX IF NOT EXISTS idx_placements_plan_id ON plant_placements(plan_id);
CREATE INDEX IF NOT EXISTS idx_calendar_plan_id ON planting_calendar_items(plan_id);
CREATE INDEX IF NOT EXISTS idx_report_jobs_user_id ON report_jobs(user_id);
