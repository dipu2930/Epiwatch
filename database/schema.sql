-- ============================================================
-- EpiWatch Database Schema
-- PostgreSQL 15+
-- ============================================================

-- Extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pg_trgm";

-- ============================================================
-- ENUMS
-- ============================================================
CREATE TYPE user_role AS ENUM ('admin', 'analyst', 'viewer', 'doctor');
CREATE TYPE alert_severity AS ENUM ('critical', 'warning', 'info', 'monitoring');
CREATE TYPE case_status AS ENUM ('isolated', 'hospitalized', 'recovered', 'deceased', 'monitoring');
CREATE TYPE signal_source AS ENUM ('news', 'social', 'report', 'who', 'government');
CREATE TYPE risk_level AS ENUM ('critical', 'high', 'moderate', 'low');
CREATE TYPE disease_type AS ENUM (
  'dengue', 'malaria', 'cholera', 'typhoid', 'influenza',
  'encephalitis', 'hepatitis', 'tuberculosis', 'covid19',
  'leptospirosis', 'unknown'
);

-- ============================================================
-- USERS & AUTH
-- ============================================================
CREATE TABLE users (
  id            UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  email         VARCHAR(255) UNIQUE NOT NULL,
  name          VARCHAR(255) NOT NULL,
  password_hash VARCHAR(255) NOT NULL,
  role          user_role NOT NULL DEFAULT 'viewer',
  organization  VARCHAR(255),
  designation   VARCHAR(255),
  medical_license VARCHAR(255),
  is_active     BOOLEAN NOT NULL DEFAULT true,
  last_login    TIMESTAMPTZ,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at    TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE refresh_tokens (
  id         UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id    UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  token      TEXT NOT NULL UNIQUE,
  expires_at TIMESTAMPTZ NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ============================================================
-- GEOGRAPHY
-- ============================================================
CREATE TABLE states (
  id         SERIAL PRIMARY KEY,
  code       VARCHAR(10) UNIQUE NOT NULL,
  name       VARCHAR(100) NOT NULL,
  region     VARCHAR(50),
  population BIGINT,
  area_km2   INTEGER,
  latitude   DECIMAL(10,7),
  longitude  DECIMAL(10,7),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE districts (
  id           SERIAL PRIMARY KEY,
  state_id     INTEGER NOT NULL REFERENCES states(id) ON DELETE CASCADE,
  code         VARCHAR(20) UNIQUE NOT NULL,
  name         VARCHAR(100) NOT NULL,
  population   BIGINT,
  area_km2     INTEGER,
  latitude     DECIMAL(10,7),
  longitude    DECIMAL(10,7),
  is_tribal    BOOLEAN DEFAULT false,
  is_urban     BOOLEAN DEFAULT false,
  created_at   TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ============================================================
-- DISEASES
-- ============================================================
CREATE TABLE diseases (
  id                  SERIAL PRIMARY KEY,
  code                VARCHAR(20) UNIQUE NOT NULL,
  name                VARCHAR(100) NOT NULL,
  type                disease_type NOT NULL,
  category            VARCHAR(50),  -- vector-borne, water-borne, airborne, etc.
  incubation_days_min INTEGER,
  incubation_days_max INTEGER,
  is_notifiable       BOOLEAN DEFAULT true,
  icd10_code          VARCHAR(10),
  description         TEXT,
  keywords            TEXT[],       -- for NLP matching
  created_at          TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ============================================================
-- OUTBREAK REPORTS (central table)
-- ============================================================
CREATE TABLE outbreak_reports (
  id               UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  district_id      INTEGER NOT NULL REFERENCES districts(id),
  state_id         INTEGER NOT NULL REFERENCES states(id),
  disease_id       INTEGER NOT NULL REFERENCES diseases(id),
  reported_by      UUID REFERENCES users(id),
  report_date      DATE NOT NULL DEFAULT CURRENT_DATE,
  onset_date       DATE,
  total_cases      INTEGER NOT NULL DEFAULT 0,
  new_cases        INTEGER NOT NULL DEFAULT 0,
  deaths           INTEGER NOT NULL DEFAULT 0,
  recovered        INTEGER NOT NULL DEFAULT 0,
  hospitalized     INTEGER NOT NULL DEFAULT 0,
  risk_level       risk_level NOT NULL DEFAULT 'low',
  risk_score       DECIMAL(4,2),   -- 0-10 AI score
  is_confirmed     BOOLEAN DEFAULT false,
  is_active        BOOLEAN DEFAULT true,
  source           VARCHAR(255),
  notes            TEXT,
  created_at       TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at       TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_outbreak_district ON outbreak_reports(district_id);
CREATE INDEX idx_outbreak_state ON outbreak_reports(state_id);
CREATE INDEX idx_outbreak_disease ON outbreak_reports(disease_id);
CREATE INDEX idx_outbreak_date ON outbreak_reports(report_date DESC);
CREATE INDEX idx_outbreak_risk ON outbreak_reports(risk_level);
CREATE INDEX idx_outbreak_active ON outbreak_reports(is_active) WHERE is_active = true;

-- ============================================================
-- CASE DETAILS
-- ============================================================
CREATE TABLE cases (
  id               UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  case_ref         VARCHAR(20) UNIQUE NOT NULL,  -- e.g. EW-24091
  outbreak_id      UUID REFERENCES outbreak_reports(id),
  district_id      INTEGER NOT NULL REFERENCES districts(id),
  disease_id       INTEGER NOT NULL REFERENCES diseases(id),
  patient_age      INTEGER,
  patient_sex      CHAR(1),  -- M/F/O
  onset_date       DATE,
  reported_date    DATE NOT NULL DEFAULT CURRENT_DATE,
  lab_result       VARCHAR(20) DEFAULT 'pending',  -- confirmed/pending/negative/inconclusive
  status           case_status NOT NULL DEFAULT 'monitoring',
  hospitalized_at  TIMESTAMPTZ,
  discharged_at    TIMESTAMPTZ,
  outcome          VARCHAR(50),
  notes            TEXT,
  created_by       UUID REFERENCES users(id),
  created_at       TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at       TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_cases_outbreak ON cases(outbreak_id);
CREATE INDEX idx_cases_district ON cases(district_id);
CREATE INDEX idx_cases_status ON cases(status);
CREATE INDEX idx_cases_ref ON cases(case_ref);

-- ============================================================
-- ALERTS
-- ============================================================
CREATE TABLE alerts (
  id             UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  outbreak_id    UUID REFERENCES outbreak_reports(id),
  district_id    INTEGER REFERENCES districts(id),
  state_id       INTEGER REFERENCES states(id),
  disease_id     INTEGER REFERENCES diseases(id),
  severity       alert_severity NOT NULL DEFAULT 'info',
  title          VARCHAR(255) NOT NULL,
  description    TEXT NOT NULL,
  risk_score     DECIMAL(4,2),
  tags           TEXT[],
  is_read        BOOLEAN DEFAULT false,
  is_resolved    BOOLEAN DEFAULT false,
  resolved_by    UUID REFERENCES users(id),
  resolved_at    TIMESTAMPTZ,
  auto_generated BOOLEAN DEFAULT false,
  created_at     TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_alerts_severity ON alerts(severity);
CREATE INDEX idx_alerts_created ON alerts(created_at DESC);
CREATE INDEX idx_alerts_unread ON alerts(is_read) WHERE is_read = false;

-- ============================================================
-- NLP SIGNALS
-- ============================================================
CREATE TABLE nlp_signals (
  id             UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  source         signal_source NOT NULL,
  source_url     TEXT,
  source_name    VARCHAR(255),
  raw_text       TEXT NOT NULL,
  language       VARCHAR(10) NOT NULL DEFAULT 'en',
  keywords       TEXT[],
  district_id    INTEGER REFERENCES districts(id),
  state_id       INTEGER REFERENCES states(id),
  disease_id     INTEGER REFERENCES diseases(id),
  relevance_score DECIMAL(4,3),  -- 0.000-1.000
  sentiment      DECIMAL(4,3),   -- -1 to 1
  is_processed   BOOLEAN DEFAULT false,
  alert_triggered BOOLEAN DEFAULT false,
  published_at   TIMESTAMPTZ,
  processed_at   TIMESTAMPTZ,
  created_at     TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_nlp_state ON nlp_signals(state_id);
CREATE INDEX idx_nlp_score ON nlp_signals(relevance_score DESC);
CREATE INDEX idx_nlp_source ON nlp_signals(source);
CREATE INDEX idx_nlp_created ON nlp_signals(created_at DESC);
CREATE INDEX idx_nlp_text ON nlp_signals USING gin(to_tsvector('english', raw_text));

-- ============================================================
-- PREDICTIONS
-- ============================================================
CREATE TABLE predictions (
  id                UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  district_id       INTEGER REFERENCES districts(id),
  state_id          INTEGER NOT NULL REFERENCES states(id),
  disease_id        INTEGER NOT NULL REFERENCES diseases(id),
  model_version     VARCHAR(20) NOT NULL,
  prediction_date   DATE NOT NULL DEFAULT CURRENT_DATE,
  horizon_days      INTEGER NOT NULL,  -- 14 or 30
  predicted_cases   INTEGER,
  cases_lower_ci    INTEGER,
  cases_upper_ci    INTEGER,
  risk_level        risk_level,
  confidence        DECIMAL(5,4),  -- 0.0000-1.0000
  trend_pct         DECIMAL(8,2),
  days_to_peak      INTEGER,
  model_accuracy    DECIMAL(5,4),
  features_used     JSONB,
  created_at        TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_pred_state ON predictions(state_id);
CREATE INDEX idx_pred_disease ON predictions(disease_id);
CREATE INDEX idx_pred_date ON predictions(prediction_date DESC);

-- ============================================================
-- WEATHER DATA
-- ============================================================
CREATE TABLE weather_data (
  id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  district_id     INTEGER REFERENCES districts(id),
  state_id        INTEGER NOT NULL REFERENCES states(id),
  recorded_date   DATE NOT NULL,
  temperature_max DECIMAL(5,2),
  temperature_min DECIMAL(5,2),
  temperature_avg DECIMAL(5,2),
  humidity        DECIMAL(5,2),
  rainfall_mm     DECIMAL(8,2),
  wind_speed      DECIMAL(5,2),
  uv_index        DECIMAL(4,1),
  source          VARCHAR(50) DEFAULT 'openweather',
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(district_id, state_id, recorded_date)
);

CREATE INDEX idx_weather_state_date ON weather_data(state_id, recorded_date DESC);

-- ============================================================
-- AUDIT LOG
-- ============================================================
CREATE TABLE audit_logs (
  id          UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id     UUID REFERENCES users(id),
  action      VARCHAR(100) NOT NULL,
  entity_type VARCHAR(50),
  entity_id   TEXT,
  old_values  JSONB,
  new_values  JSONB,
  ip_address  INET,
  user_agent  TEXT,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_audit_user ON audit_logs(user_id);
CREATE INDEX idx_audit_created ON audit_logs(created_at DESC);

-- ============================================================
-- VIEWS
-- ============================================================

-- Active outbreak summary per state
CREATE OR REPLACE VIEW v_state_outbreak_summary AS
SELECT
  s.id AS state_id,
  s.name AS state_name,
  s.code AS state_code,
  s.latitude,
  s.longitude,
  COUNT(DISTINCT or2.id) AS active_outbreaks,
  COALESCE(SUM(or2.total_cases), 0) AS total_cases,
  COALESCE(SUM(or2.deaths), 0) AS total_deaths,
  COALESCE(SUM(or2.recovered), 0) AS total_recovered,
  MAX(or2.risk_score) AS max_risk_score,
  (ARRAY_AGG(or2.risk_level ORDER BY
    CASE or2.risk_level
      WHEN 'critical' THEN 4
      WHEN 'high' THEN 3
      WHEN 'moderate' THEN 2
      ELSE 1
    END DESC
  ))[1] AS highest_risk_level
FROM states s
LEFT JOIN outbreak_reports or2 ON or2.state_id = s.id AND or2.is_active = true
GROUP BY s.id, s.name, s.code, s.latitude, s.longitude;

-- Dashboard metrics
CREATE OR REPLACE VIEW v_dashboard_metrics AS
SELECT
  COUNT(DISTINCT CASE WHEN is_active THEN id END) AS active_outbreaks,
  COALESCE(SUM(CASE WHEN report_date >= CURRENT_DATE - 30 THEN total_cases ELSE 0 END), 0) AS cases_30d,
  COALESCE(SUM(CASE WHEN report_date >= CURRENT_DATE - 30 THEN recovered ELSE 0 END), 0) AS recovered_30d,
  COALESCE(SUM(CASE WHEN report_date >= CURRENT_DATE - 30 THEN deaths ELSE 0 END), 0) AS deaths_30d,
  ROUND(AVG(CASE WHEN is_active THEN risk_score END), 1) AS avg_risk_score
FROM outbreak_reports;

-- ============================================================
-- FUNCTIONS & TRIGGERS
-- ============================================================

-- Auto-update updated_at
CREATE OR REPLACE FUNCTION update_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_outbreak_updated_at
  BEFORE UPDATE ON outbreak_reports
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();

CREATE TRIGGER trg_cases_updated_at
  BEFORE UPDATE ON cases
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();

CREATE TRIGGER trg_users_updated_at
  BEFORE UPDATE ON users
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();

-- Auto-generate case_ref
CREATE OR REPLACE FUNCTION generate_case_ref()
RETURNS TRIGGER AS $$
BEGIN
  IF NEW.case_ref IS NULL OR NEW.case_ref = '' THEN
    NEW.case_ref = 'EW-' || TO_CHAR(NOW(), 'YY') ||
      LPAD(NEXTVAL('case_ref_seq')::TEXT, 5, '0');
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE SEQUENCE IF NOT EXISTS case_ref_seq START 10000;
CREATE TRIGGER trg_case_ref
  BEFORE INSERT ON cases
  FOR EACH ROW EXECUTE FUNCTION generate_case_ref();
