-- SentinelOps Row-Level Security (RLS) & Table Access Policies
-- Traceability: Spec §8.2, §15, Appendix N.5
-- Authors: Sai Krishnaa (Backend & Platform Lead)

-- Create minimal auth schema and uid() function stub if running on local Postgres
CREATE SCHEMA IF NOT EXISTS auth;
CREATE OR REPLACE FUNCTION auth.uid() RETURNS UUID AS $$
BEGIN
  RETURN COALESCE(
    NULLIF(current_setting('request.jwt.claim.sub', true), '')::UUID,
    '00000000-0000-0000-0000-000000000000'::UUID
  );
END;
$$ LANGUAGE plpgsql STABLE;

-- 1. Enable RLS on all primary tables
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE services ENABLE ROW LEVEL SECURITY;
ALTER TABLE service_dependencies ENABLE ROW LEVEL SECURITY;
ALTER TABLE incidents ENABLE ROW LEVEL SECURITY;
ALTER TABLE incident_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE alerts ENABLE ROW LEVEL SECURITY;
ALTER TABLE deployments ENABLE ROW LEVEL SECURITY;
ALTER TABLE investigations ENABLE ROW LEVEL SECURITY;
ALTER TABLE evidence_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE hypotheses ENABLE ROW LEVEL SECURITY;
ALTER TABLE hypothesis_evidence ENABLE ROW LEVEL SECURITY;
ALTER TABLE runbooks ENABLE ROW LEVEL SECURITY;
ALTER TABLE runbook_versions ENABLE ROW LEVEL SECURITY;
ALTER TABLE remediation_proposals ENABLE ROW LEVEL SECURITY;
ALTER TABLE approvals ENABLE ROW LEVEL SECURITY;
ALTER TABLE action_executions ENABLE ROW LEVEL SECURITY;
ALTER TABLE verification_results ENABLE ROW LEVEL SECURITY;
ALTER TABLE background_jobs ENABLE ROW LEVEL SECURITY;
ALTER TABLE audit_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE provider_usage ENABLE ROW LEVEL SECURITY;
ALTER TABLE demo_scenario_runs ENABLE ROW LEVEL SECURITY;
ALTER TABLE idempotency_records ENABLE ROW LEVEL SECURITY;
ALTER TABLE agent_identities ENABLE ROW LEVEL SECURITY;
ALTER TABLE agent_capabilities ENABLE ROW LEVEL SECURITY;
ALTER TABLE agent_runs ENABLE ROW LEVEL SECURITY;
ALTER TABLE agent_run_steps ENABLE ROW LEVEL SECURITY;

-- 2. Profiles Table Policies
-- Authenticated users can view their own profile
DROP POLICY IF EXISTS p_profiles_read_own ON profiles;
CREATE POLICY p_profiles_read_own ON profiles
  FOR SELECT
  TO authenticated
  USING (id = auth.uid());

-- Service role bypass for backend administration
DROP POLICY IF EXISTS p_profiles_service_role ON profiles;
CREATE POLICY p_profiles_service_role ON profiles
  FOR ALL
  TO service_role
  USING (true)
  WITH CHECK (true);

-- 3. Incidents & Services Read-Only Policies for Authenticated Users
DROP POLICY IF EXISTS p_incidents_read_authenticated ON incidents;
CREATE POLICY p_incidents_read_authenticated ON incidents
  FOR SELECT
  TO authenticated
  USING (archived_at IS NULL);

DROP POLICY IF EXISTS p_services_read_authenticated ON services;
CREATE POLICY p_services_read_authenticated ON services
  FOR SELECT
  TO authenticated
  USING (true);

DROP POLICY IF EXISTS p_runbooks_read_authenticated ON runbooks;
CREATE POLICY p_runbooks_read_authenticated ON runbooks
  FOR SELECT
  TO authenticated
  USING (archived_at IS NULL);

DROP POLICY IF EXISTS p_runbook_versions_read_authenticated ON runbook_versions;
CREATE POLICY p_runbook_versions_read_authenticated ON runbook_versions
  FOR SELECT
  TO authenticated
  USING (true);

-- 4. Service Role Policies for Backend Operational Tables
DROP POLICY IF EXISTS p_background_jobs_service_role ON background_jobs;
CREATE POLICY p_background_jobs_service_role ON background_jobs
  FOR ALL
  TO service_role
  USING (true)
  WITH CHECK (true);

DROP POLICY IF EXISTS p_audit_events_insert_service_role ON audit_events;
CREATE POLICY p_audit_events_insert_service_role ON audit_events
  FOR INSERT
  TO service_role
  WITH CHECK (true);

DROP POLICY IF EXISTS p_audit_events_select_service_role ON audit_events;
CREATE POLICY p_audit_events_select_service_role ON audit_events
  FOR SELECT
  TO service_role
  USING (true);

-- 5. Revoke default public access on sensitive operational tables (Appendix N.5)
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'anon') THEN
    REVOKE ALL ON audit_events FROM anon;
    REVOKE ALL ON background_jobs FROM anon;
    REVOKE ALL ON idempotency_records FROM anon;
    REVOKE ALL ON agent_capabilities FROM anon;
    REVOKE ALL ON remediation_proposals FROM anon;
    REVOKE ALL ON approvals FROM anon;
    REVOKE ALL ON action_executions FROM anon;
  END IF;
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'authenticated') THEN
    REVOKE UPDATE, DELETE ON audit_events FROM authenticated;
    REVOKE ALL ON background_jobs FROM authenticated;
    REVOKE ALL ON idempotency_records FROM authenticated;
  END IF;
END $$;

