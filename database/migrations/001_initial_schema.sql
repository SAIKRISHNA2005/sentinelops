-- SentinelOps Initial Schema Migration
-- Traceability: Spec §7, §8, §28, Appendix Q.3 Invariants
-- Authors: Sai Krishnaa (Backend & Platform Lead)

CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- 1. Sequence for human-readable incident numbers (INC-0001, INC-0002, ...)
CREATE SEQUENCE IF NOT EXISTS incident_number_seq
  START WITH 1
  INCREMENT BY 1
  MINVALUE 1
  MAXVALUE 9999
  CYCLE;

-- Helper function to generate INC-XXXX formatted string
CREATE OR REPLACE FUNCTION generate_incident_number()
RETURNS VARCHAR(16) AS $$
BEGIN
  RETURN 'INC-' || LPAD(nextval('incident_number_seq')::TEXT, 4, '0');
END;
$$ LANGUAGE plpgsql;

-- 2. Services Catalog Table
CREATE TABLE IF NOT EXISTS services (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name VARCHAR(64) UNIQUE NOT NULL,
  tier VARCHAR(16) NOT NULL CHECK (tier IN ('tier-1', 'tier-2', 'tier-3')),
  repository_url VARCHAR(255),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 3. Incidents Table
CREATE TABLE IF NOT EXISTS incidents (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  incident_number VARCHAR(16) UNIQUE NOT NULL,
  title VARCHAR(255) NOT NULL,
  severity VARCHAR(16) NOT NULL CHECK (severity IN ('critical', 'high', 'medium', 'low')),
  status VARCHAR(16) NOT NULL CHECK (status IN ('investigating', 'identified', 'mitigating', 'resolved')),
  environment VARCHAR(16) NOT NULL CHECK (environment IN ('production', 'staging', 'development')),
  service_id UUID NOT NULL REFERENCES services(id) ON DELETE RESTRICT,
  service_name VARCHAR(64) NOT NULL,
  summary TEXT NOT NULL,
  root_cause_hypothesis TEXT,
  affected_components JSONB NOT NULL DEFAULT '[]'::jsonb,
  evidence_ids JSONB NOT NULL DEFAULT '[]'::jsonb,
  remediation_plan_id UUID,
  version INTEGER NOT NULL DEFAULT 1 CHECK (version >= 1),
  is_fixture BOOLEAN NOT NULL DEFAULT false,
  detected_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  resolved_at TIMESTAMPTZ,
  archived_at TIMESTAMPTZ DEFAULT NULL
);

-- Indexes for incident queries
CREATE INDEX IF NOT EXISTS idx_incidents_status_severity ON incidents(status, severity) WHERE archived_at IS NULL;
CREATE INDEX IF NOT EXISTS idx_incidents_environment ON incidents(environment) WHERE archived_at IS NULL;
CREATE INDEX IF NOT EXISTS idx_incidents_service_id ON incidents(service_id) WHERE archived_at IS NULL;
CREATE INDEX IF NOT EXISTS idx_incidents_detected_at ON incidents(detected_at DESC);

-- 4. PostgreSQL Durable Job Queue Table (ADR-002: Zero BullMQ)
CREATE TABLE IF NOT EXISTS background_jobs (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  type VARCHAR(32) NOT NULL CHECK (type IN ('investigation', 'telemetry_digest', 'remediation_simulation', 'report_generation')),
  status VARCHAR(16) NOT NULL DEFAULT 'queued' CHECK (status IN ('queued', 'claimed', 'completed', 'failed', 'cancelled')),
  payload JSONB NOT NULL DEFAULT '{}'::jsonb,
  result JSONB DEFAULT NULL,
  error_message TEXT DEFAULT NULL,
  attempts INTEGER NOT NULL DEFAULT 0,
  max_attempts INTEGER NOT NULL DEFAULT 3,
  priority INTEGER NOT NULL DEFAULT 5 CHECK (priority BETWEEN 1 AND 10),
  locked_by VARCHAR(64) DEFAULT NULL,
  locked_at TIMESTAMPTZ DEFAULT NULL,
  scheduled_for TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  completed_at TIMESTAMPTZ DEFAULT NULL,
  is_fixture BOOLEAN NOT NULL DEFAULT false
);

-- Index for queue worker pickup with FOR UPDATE SKIP LOCKED
CREATE INDEX IF NOT EXISTS idx_jobs_pickup ON background_jobs(status, scheduled_for, priority, created_at)
  WHERE status = 'queued';
CREATE INDEX IF NOT EXISTS idx_jobs_locked ON background_jobs(status, locked_at)
  WHERE status = 'claimed';

-- 5. Append-Only Security Audit Logs Table (ADR-001, ADR-006)
CREATE TABLE IF NOT EXISTS audit_logs (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  action VARCHAR(64) NOT NULL,
  actor_id VARCHAR(64) NOT NULL,
  actor_role VARCHAR(16) NOT NULL CHECK (actor_role IN ('admin', 'operator', 'viewer')),
  resource_type VARCHAR(32) NOT NULL CHECK (resource_type IN ('incident', 'remediation', 'job', 'service')),
  resource_id VARCHAR(64) NOT NULL,
  details JSONB NOT NULL DEFAULT '{}'::jsonb,
  ip_address VARCHAR(45),
  user_agent TEXT,
  timestamp TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  is_fixture BOOLEAN NOT NULL DEFAULT false
);

CREATE INDEX IF NOT EXISTS idx_audit_resource ON audit_logs(resource_type, resource_id);
CREATE INDEX IF NOT EXISTS idx_audit_timestamp ON audit_logs(timestamp DESC);
CREATE INDEX IF NOT EXISTS idx_audit_actor ON audit_logs(actor_id, actor_role);

