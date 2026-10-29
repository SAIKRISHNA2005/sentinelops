-- Migration 005: Incident Lifecycle Statuses & Service Registry Enhancements
-- Traceability: Spec Feature 4, Appendix B.1, Appendix Q.3 Invariants
-- Authors: Sai Krishnaa (Backend & Platform Lead)

-- 1. Extend incident status check constraint to support 'open' and 'acknowledged'
ALTER TABLE incidents DROP CONSTRAINT IF EXISTS incidents_status_check;
ALTER TABLE incidents ADD CONSTRAINT incidents_status_check 
  CHECK (status IN ('open', 'acknowledged', 'investigating', 'identified', 'mitigating', 'resolved'));

-- 2. Add assignee columns and resolution summary to incidents
ALTER TABLE incidents ADD COLUMN IF NOT EXISTS assignee_id UUID REFERENCES profiles(id) ON DELETE SET NULL;
ALTER TABLE incidents ADD COLUMN IF NOT EXISTS assignee_name VARCHAR(128);
ALTER TABLE incidents ADD COLUMN IF NOT EXISTS resolution_summary TEXT;

-- 3. Enhance services table with dependencies, environment, version, and soft-delete
ALTER TABLE services ADD COLUMN IF NOT EXISTS dependencies JSONB NOT NULL DEFAULT '[]'::jsonb;
ALTER TABLE services ADD COLUMN IF NOT EXISTS archived_at TIMESTAMPTZ DEFAULT NULL;
ALTER TABLE services ADD COLUMN IF NOT EXISTS environment VARCHAR(16) NOT NULL DEFAULT 'production' CHECK (environment IN ('production', 'staging', 'development'));
ALTER TABLE services ADD COLUMN IF NOT EXISTS version INTEGER NOT NULL DEFAULT 1 CHECK (version >= 1);
ALTER TABLE services ADD COLUMN IF NOT EXISTS description TEXT;

-- 4. Incident Reopens Table (Spec Appendix B.1: Reopen requires reason and records history)
CREATE TABLE IF NOT EXISTS incident_reopens (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  incident_id UUID NOT NULL REFERENCES incidents(id) ON DELETE CASCADE,
  reopened_by VARCHAR(64) NOT NULL,
  reason TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_incident_reopens_incident ON incident_reopens(incident_id, created_at DESC);

-- 5. Enable RLS on incident_reopens
ALTER TABLE incident_reopens ENABLE ROW LEVEL SECURITY;
CREATE POLICY incident_reopens_authenticated_read ON incident_reopens
  FOR SELECT TO authenticated USING (true);

