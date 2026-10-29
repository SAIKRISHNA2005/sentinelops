-- SentinelOps Core Domain Tables Migration
-- Traceability: Spec §8.1, §8.2, Appendix O.3, Appendix Q.3 Invariants
-- Authors: Sai Krishnaa (Backend & Platform Lead)

-- 1. Profiles Table (Mapped to Supabase Auth User ID)
CREATE TABLE IF NOT EXISTS profiles (
  id UUID PRIMARY KEY,
  email VARCHAR(255) UNIQUE NOT NULL,
  display_name VARCHAR(128) NOT NULL,
  role VARCHAR(16) NOT NULL DEFAULT 'viewer' CHECK (role IN ('admin', 'responder', 'viewer')),
  avatar_url VARCHAR(512),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_profiles_role ON profiles(role);

-- 2. Organizations & Memberships (Future Multi-Tenancy)
CREATE TABLE IF NOT EXISTS organizations (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name VARCHAR(128) NOT NULL,
  slug VARCHAR(64) UNIQUE NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS organization_members (
  organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  role VARCHAR(16) NOT NULL CHECK (role IN ('owner', 'admin', 'member')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (organization_id, user_id)
);

-- 3. Service Dependencies Table
CREATE TABLE IF NOT EXISTS service_dependencies (
  source_service_id UUID NOT NULL REFERENCES services(id) ON DELETE CASCADE,
  target_service_id UUID NOT NULL REFERENCES services(id) ON DELETE CASCADE,
  dependency_type VARCHAR(32) NOT NULL DEFAULT 'sync_http' CHECK (dependency_type IN ('sync_http', 'async_queue', 'database', 'cache')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (source_service_id, target_service_id),
  CONSTRAINT chk_no_self_link CHECK (source_service_id != target_service_id)
);

-- 4. Incident Events Timeline
CREATE TABLE IF NOT EXISTS incident_events (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  incident_id UUID NOT NULL REFERENCES incidents(id) ON DELETE CASCADE,
  event_type VARCHAR(64) NOT NULL,
  occurred_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  actor_id VARCHAR(64),
  source VARCHAR(32) NOT NULL DEFAULT 'system',
  related_entity VARCHAR(64),
  payload JSONB NOT NULL DEFAULT '{}'::jsonb
);

CREATE INDEX IF NOT EXISTS idx_incident_events_incident ON incident_events(incident_id, occurred_at DESC);

-- 5. Ingested Alerts Table
CREATE TABLE IF NOT EXISTS alerts (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  source VARCHAR(64) NOT NULL,
  rule_name VARCHAR(128) NOT NULL,
  deduplication_key VARCHAR(255) NOT NULL,
  service_id UUID NOT NULL REFERENCES services(id) ON DELETE RESTRICT,
  severity VARCHAR(16) NOT NULL CHECK (severity IN ('critical', 'high', 'medium', 'low')),
  started_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  ended_at TIMESTAMPTZ,
  labels JSONB NOT NULL DEFAULT '{}'::jsonb,
  incident_id UUID REFERENCES incidents(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_alerts_dedupe ON alerts(deduplication_key, started_at DESC);
CREATE INDEX IF NOT EXISTS idx_alerts_incident ON alerts(incident_id) WHERE incident_id IS NOT NULL;

-- 6. Deployments History
CREATE TABLE IF NOT EXISTS deployments (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  service_id UUID NOT NULL REFERENCES services(id) ON DELETE RESTRICT,
  environment VARCHAR(16) NOT NULL CHECK (environment IN ('production', 'staging', 'development')),
  version VARCHAR(64) NOT NULL,
  status VARCHAR(16) NOT NULL CHECK (status IN ('started', 'completed', 'failed', 'rolled_back')),
  commit_sha VARCHAR(64),
  actor VARCHAR(64),
  notes TEXT,
  started_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  completed_at TIMESTAMPTZ
);

CREATE INDEX IF NOT EXISTS idx_deployments_service ON deployments(service_id, completed_at DESC);

-- 7. Investigations Table
CREATE TABLE IF NOT EXISTS investigations (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  incident_id UUID NOT NULL REFERENCES incidents(id) ON DELETE CASCADE,
  status VARCHAR(16) NOT NULL DEFAULT 'queued' CHECK (status IN ('queued', 'running', 'completed', 'failed', 'cancelled')),
  started_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  completed_at TIMESTAMPTZ,
  provider VARCHAR(32) NOT NULL DEFAULT 'gemini',
  model VARCHAR(64) NOT NULL DEFAULT 'gemini-1.5-pro',
  window_start TIMESTAMPTZ,
  window_end TIMESTAMPTZ,
  ai_status VARCHAR(32) NOT NULL DEFAULT 'analyzing',
  report_json JSONB DEFAULT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_investigations_incident ON investigations(incident_id, started_at DESC);

-- 8. Evidence Items
CREATE TABLE IF NOT EXISTS evidence_items (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  investigation_id UUID NOT NULL REFERENCES investigations(id) ON DELETE CASCADE,
  source_type VARCHAR(32) NOT NULL CHECK (source_type IN ('log', 'metric', 'trace', 'diff', 'runbook')),
  source_ref VARCHAR(255) NOT NULL,
  timestamp TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  summary TEXT NOT NULL,
  redacted_payload JSONB NOT NULL DEFAULT '{}'::jsonb,
  signature VARCHAR(64) NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_evidence_investigation ON evidence_items(investigation_id, timestamp);

-- 9. Hypotheses & Evidence Relationships
CREATE TABLE IF NOT EXISTS hypotheses (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  investigation_id UUID NOT NULL REFERENCES investigations(id) ON DELETE CASCADE,
  title VARCHAR(255) NOT NULL,
  confidence_score NUMERIC(3, 2) NOT NULL CHECK (confidence_score BETWEEN 0.00 AND 1.00),
  status VARCHAR(16) NOT NULL DEFAULT 'candidate' CHECK (status IN ('candidate', 'validated', 'refuted')),
  reasoning TEXT NOT NULL,
  next_checks JSONB NOT NULL DEFAULT '[]'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS hypothesis_evidence (
  hypothesis_id UUID NOT NULL REFERENCES hypotheses(id) ON DELETE CASCADE,
  evidence_item_id UUID NOT NULL REFERENCES evidence_items(id) ON DELETE CASCADE,
  relationship VARCHAR(16) NOT NULL CHECK (relationship IN ('supports', 'contradicts')),
  PRIMARY KEY (hypothesis_id, evidence_item_id)
);

-- 10. Runbooks & Immutable Runbook Versions (with Full-Text Search)
CREATE TABLE IF NOT EXISTS runbooks (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  title VARCHAR(255) NOT NULL,
  service_id UUID REFERENCES services(id) ON DELETE SET NULL,
  status VARCHAR(16) NOT NULL DEFAULT 'published' CHECK (status IN ('draft', 'published', 'archived')),
  category VARCHAR(64) NOT NULL DEFAULT 'incident_response',
  current_version INTEGER NOT NULL DEFAULT 1,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  archived_at TIMESTAMPTZ DEFAULT NULL
);

CREATE TABLE IF NOT EXISTS runbook_versions (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  runbook_id UUID NOT NULL REFERENCES runbooks(id) ON DELETE CASCADE,
  version INTEGER NOT NULL,
  title VARCHAR(255) NOT NULL,
  content TEXT NOT NULL,
  sections JSONB NOT NULL DEFAULT '[]'::jsonb,
  search_vector TSVECTOR,
  created_by VARCHAR(64) NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (runbook_id, version)
);

-- GIN Full-Text Search index on runbook versions
CREATE INDEX IF NOT EXISTS idx_runbook_versions_search ON runbook_versions USING GIN(search_vector);

-- GIN Full-Text Search index on incidents
ALTER TABLE incidents ADD COLUMN IF NOT EXISTS search_vector TSVECTOR;
CREATE INDEX IF NOT EXISTS idx_incidents_search ON incidents USING GIN(search_vector);

-- Function to maintain incident search vector
CREATE OR REPLACE FUNCTION update_incident_search_vector()
RETURNS TRIGGER AS $$
BEGIN
  NEW.search_vector := to_tsvector('english', COALESCE(NEW.title, '') || ' ' || COALESCE(NEW.summary, ''));
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_incident_search ON incidents;
CREATE TRIGGER trg_incident_search
  BEFORE INSERT OR UPDATE ON incidents
  FOR EACH ROW EXECUTE FUNCTION update_incident_search_vector();

-- 11. Remediation Proposals & Approvals (ADR-006: Simulated-Only Execution)
CREATE TABLE IF NOT EXISTS remediation_proposals (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  incident_id UUID NOT NULL REFERENCES incidents(id) ON DELETE CASCADE,
  action_type VARCHAR(64) NOT NULL,
  target VARCHAR(255) NOT NULL,
  status VARCHAR(16) NOT NULL DEFAULT 'proposed' CHECK (status IN ('proposed', 'approved', 'rejected', 'executed', 'expired')),
  version INTEGER NOT NULL DEFAULT 1 CHECK (version >= 1),
  params JSONB NOT NULL DEFAULT '{}'::jsonb,
  risk VARCHAR(16) NOT NULL CHECK (risk IN ('low', 'medium', 'high', 'critical')),
  preconditions JSONB NOT NULL DEFAULT '[]'::jsonb,
  rollback_plan JSONB NOT NULL DEFAULT '{}'::jsonb,
  evidence_ids JSONB NOT NULL DEFAULT '[]'::jsonb,
  idempotency_key VARCHAR(128) UNIQUE NOT NULL,
  expires_at TIMESTAMPTZ NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS approvals (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  proposal_id UUID NOT NULL REFERENCES remediation_proposals(id) ON DELETE CASCADE,
  proposal_version INTEGER NOT NULL,
  approver_id VARCHAR(64) NOT NULL,
  decision VARCHAR(16) NOT NULL CHECK (decision IN ('approved', 'rejected')),
  reason TEXT NOT NULL,
  decided_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT uq_proposal_approval UNIQUE (proposal_id, proposal_version)
);

CREATE TABLE IF NOT EXISTS action_executions (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  proposal_id UUID NOT NULL REFERENCES remediation_proposals(id) ON DELETE RESTRICT,
  status VARCHAR(16) NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'running', 'completed', 'failed')),
  mode VARCHAR(16) NOT NULL DEFAULT 'simulate' CHECK (mode IN ('simulate', 'demo')),
  started_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  completed_at TIMESTAMPTZ,
  result JSONB NOT NULL DEFAULT '{}'::jsonb,
  idempotency_key VARCHAR(128) UNIQUE NOT NULL
);

CREATE TABLE IF NOT EXISTS verification_results (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  execution_id UUID NOT NULL REFERENCES action_executions(id) ON DELETE CASCADE,
  status VARCHAR(16) NOT NULL CHECK (status IN ('passed', 'failed', 'degraded')),
  measurements JSONB NOT NULL DEFAULT '{}'::jsonb,
  thresholds JSONB NOT NULL DEFAULT '{}'::jsonb,
  explanation TEXT NOT NULL,
  errors JSONB NOT NULL DEFAULT '[]'::jsonb,
  verified_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 12. Security Audit Events Table (Appendix G, Append-Only with Protection Trigger)
CREATE TABLE IF NOT EXISTS audit_events (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  actor_id VARCHAR(64) NOT NULL,
  actor_type VARCHAR(16) NOT NULL DEFAULT 'user' CHECK (actor_type IN ('user', 'system', 'worker')),
  event_type VARCHAR(64) NOT NULL,
  target_type VARCHAR(32) NOT NULL,
  target_id VARCHAR(64) NOT NULL,
  outcome VARCHAR(16) NOT NULL CHECK (outcome IN ('success', 'failure', 'denied')),
  correlation_id VARCHAR(64) NOT NULL,
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  occurred_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_audit_events_occurred ON audit_events(occurred_at DESC);
CREATE INDEX IF NOT EXISTS idx_audit_events_target ON audit_events(target_type, target_id, occurred_at DESC);
CREATE INDEX IF NOT EXISTS idx_audit_events_actor ON audit_events(actor_id, occurred_at DESC);

-- Append-Only Protection: Trigger raising an error on UPDATE or DELETE
CREATE OR REPLACE FUNCTION protect_audit_events_immutability()
RETURNS TRIGGER AS $$
BEGIN
  RAISE EXCEPTION 'Audit events table is strictly append-only. UPDATE and DELETE operations are prohibited.';
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_audit_events_immutable ON audit_events;
CREATE TRIGGER trg_audit_events_immutable
  BEFORE UPDATE OR DELETE ON audit_events
  FOR EACH ROW EXECUTE FUNCTION protect_audit_events_immutability();

-- 13. Telemetry, Scenario & Agent Lifecycle Tables (Appendix O.3)
CREATE TABLE IF NOT EXISTS provider_usage (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  provider VARCHAR(32) NOT NULL,
  model VARCHAR(64) NOT NULL,
  operation VARCHAR(32) NOT NULL,
  latency_ms INTEGER NOT NULL,
  status VARCHAR(16) NOT NULL,
  usage_metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS demo_scenario_runs (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  scenario_id VARCHAR(64) NOT NULL,
  incident_id UUID REFERENCES incidents(id) ON DELETE SET NULL,
  started_by VARCHAR(64) NOT NULL,
  started_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  seed VARCHAR(64) NOT NULL,
  status VARCHAR(16) NOT NULL DEFAULT 'running'
);

CREATE TABLE IF NOT EXISTS idempotency_records (
  key VARCHAR(128) NOT NULL,
  endpoint VARCHAR(128) NOT NULL,
  actor_id VARCHAR(64) NOT NULL,
  request_hash VARCHAR(64) NOT NULL,
  response_snapshot JSONB NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  expires_at TIMESTAMPTZ NOT NULL,
  PRIMARY KEY (key, endpoint, actor_id)
);

CREATE TABLE IF NOT EXISTS agent_identities (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name VARCHAR(64) UNIQUE NOT NULL,
  description TEXT,
  status VARCHAR(16) NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'revoked')),
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  revoked_at TIMESTAMPTZ
);

CREATE TABLE IF NOT EXISTS agent_capabilities (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  agent_identity_id UUID NOT NULL REFERENCES agent_identities(id) ON DELETE CASCADE,
  tool_name VARCHAR(64) NOT NULL,
  scope_json JSONB NOT NULL DEFAULT '{}'::jsonb,
  max_calls INTEGER NOT NULL DEFAULT 50,
  expires_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS agent_runs (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  agent_identity_id UUID NOT NULL REFERENCES agent_identities(id) ON DELETE RESTRICT,
  initiated_by_user_id UUID REFERENCES profiles(id) ON DELETE SET NULL,
  incident_id UUID REFERENCES incidents(id) ON DELETE CASCADE,
  status VARCHAR(16) NOT NULL DEFAULT 'running' CHECK (status IN ('running', 'completed', 'failed', 'cancelled')),
  started_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  completed_at TIMESTAMPTZ,
  correlation_id VARCHAR(64) NOT NULL,
  policy_version VARCHAR(32) NOT NULL DEFAULT '1.0.0'
);

CREATE TABLE IF NOT EXISTS agent_run_steps (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  agent_run_id UUID NOT NULL REFERENCES agent_runs(id) ON DELETE CASCADE,
  sequence INTEGER NOT NULL,
  step_type VARCHAR(32) NOT NULL,
  tool_name VARCHAR(64) NOT NULL,
  input_redacted JSONB NOT NULL DEFAULT '{}'::jsonb,
  output_summary TEXT,
  outcome VARCHAR(16) NOT NULL CHECK (outcome IN ('ok', 'denied', 'error', 'unavailable')),
  duration_ms INTEGER NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (agent_run_id, sequence)
);

