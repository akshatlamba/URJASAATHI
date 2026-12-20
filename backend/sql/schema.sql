-- URJASATHI PostgreSQL Schema (DDL)
-- Mirrors SQLAlchemy models in backend/app/models.py
-- Target: PostgreSQL 16+

CREATE TABLE IF NOT EXISTS users (
    id                VARCHAR(32) PRIMARY KEY,
    name              VARCHAR(120) NOT NULL,
    email             VARCHAR(160) NOT NULL UNIQUE,
    password_hash     VARCHAR(256) NOT NULL,
    role              VARCHAR(24) NOT NULL CHECK (role IN ('CONSUMER', 'OPERATOR', 'ADMIN')),
    office            VARCHAR(120),
    consumer_account  VARCHAR(40),
    is_active         BOOLEAN NOT NULL DEFAULT TRUE,
    created_at        TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_users_role ON users (role);
CREATE INDEX IF NOT EXISTS idx_users_consumer_account ON users (consumer_account);

CREATE TABLE IF NOT EXISTS complaints (
    id                  VARCHAR(32) PRIMARY KEY,
    seq_number          INTEGER NOT NULL UNIQUE,
    text                TEXT NOT NULL,
    consumer_account    VARCHAR(40) NOT NULL,
    consumer_name       VARCHAR(120),
    phone               VARCHAR(32),
    submitted_at        TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    status              VARCHAR(24) NOT NULL DEFAULT 'OPEN' CHECK (status IN ('OPEN', 'IN_PROGRESS', 'RESOLVED')),
    category            VARCHAR(24) NOT NULL CHECK (category IN ('SUPPLY', 'BILLING', 'METER', 'SAFETY')),
    recommended_office  VARCHAR(120) NOT NULL,

    predicted_hours     DOUBLE PRECISION NOT NULL CHECK (predicted_hours >= 0),
    sla_limit_hours     DOUBLE PRECISION NOT NULL CHECK (sla_limit_hours > 0),
    sla_risk            VARCHAR(16) NOT NULL CHECK (sla_risk IN ('LOW', 'MEDIUM', 'HIGH')),
    priority            VARCHAR(16) NOT NULL CHECK (priority IN ('URGENT', 'HIGH', 'NORMAL')),

    confidence          DOUBLE PRECISION NOT NULL CHECK (confidence >= 0 AND confidence <= 1),
    needs_review        BOOLEAN NOT NULL DEFAULT FALSE,
    safety_flag         BOOLEAN NOT NULL DEFAULT FALSE,

    reasons             JSONB NOT NULL DEFAULT '[]'::jsonb,
    location            JSONB,

    feeder              VARCHAR(120),
    safety_rule         VARCHAR(256),
    photo_url           VARCHAR(512),
    photo_count         INTEGER NOT NULL DEFAULT 0 CHECK (photo_count >= 0 AND photo_count <= 3),
    nearest_unit        VARCHAR(120),
    distance_km         DOUBLE PRECISION,
    eta_mins            INTEGER,

    model_version       VARCHAR(32) NOT NULL DEFAULT 'v2.4-local',
    updated_at          TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_complaints_queue_sort
    ON complaints (safety_flag DESC, sla_risk DESC, submitted_at ASC);
CREATE INDEX IF NOT EXISTS idx_complaints_status ON complaints (status);
CREATE INDEX IF NOT EXISTS idx_complaints_category ON complaints (category);
CREATE INDEX IF NOT EXISTS idx_complaints_office ON complaints (recommended_office);
CREATE INDEX IF NOT EXISTS idx_complaints_needs_review ON complaints (needs_review);
CREATE INDEX IF NOT EXISTS idx_complaints_consumer_account ON complaints (consumer_account);

CREATE TABLE IF NOT EXISTS audit_logs (
    id              VARCHAR(32) PRIMARY KEY,
    seq_number      INTEGER NOT NULL UNIQUE,
    complaint_id    VARCHAR(32) NOT NULL REFERENCES complaints(id) ON DELETE CASCADE,
    timestamp       VARCHAR(64) NOT NULL,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    ai_prediction   VARCHAR(128) NOT NULL,
    model_version   VARCHAR(32) NOT NULL,
    reviewer        VARCHAR(120) NOT NULL,
    final_decision  VARCHAR(24) NOT NULL CHECK (final_decision IN ('Accepted', 'Corrected', 'Escalated')),
    changed         BOOLEAN NOT NULL DEFAULT FALSE,
    before          TEXT NOT NULL,
    after           TEXT NOT NULL,
    comment         TEXT
);

CREATE INDEX IF NOT EXISTS idx_audit_logs_complaint_id ON audit_logs (complaint_id);
CREATE INDEX IF NOT EXISTS idx_audit_logs_created_at ON audit_logs (created_at DESC);
CREATE INDEX IF NOT EXISTS idx_audit_logs_final_decision ON audit_logs (final_decision);

CREATE TABLE IF NOT EXISTS system_settings (
    key         VARCHAR(64) PRIMARY KEY,
    value       VARCHAR(256) NOT NULL,
    updated_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
