-- ==============================================================================
-- Migration 009: Incident Reports & Evidence Export
-- Traceability: Spec Feature 10, Appendix K, Appendix N.9, ADR-001
-- Authors: Sai Krishnaa (Backend & Infrastructure Lead)
-- ==============================================================================

-- 1. Create reports table for post-incident reviews and compliance exports
CREATE TABLE IF NOT EXISTS reports (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    incident_id UUID NOT NULL REFERENCES incidents(id) ON DELETE CASCADE,
    version INTEGER NOT NULL DEFAULT 1,
    status VARCHAR(32) NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'final', 'archived')),
    title VARCHAR(255) NOT NULL,
    executive_summary TEXT,
    impact TEXT DEFAULT 'unknown',
    detection_source VARCHAR(64) DEFAULT 'alert',
    detection_rule_name VARCHAR(128),
    root_cause_status VARCHAR(32) NOT NULL DEFAULT 'undetermined' CHECK (root_cause_status IN ('confirmed', 'likely', 'undetermined')),
    resolution TEXT,
    follow_ups JSONB NOT NULL DEFAULT '[]'::jsonb,
    limitations JSONB NOT NULL DEFAULT '[]'::jsonb,
    generated_json JSONB NOT NULL,
    narrative_markdown TEXT NOT NULL,
    created_by VARCHAR(128) NOT NULL DEFAULT 'system',
    updated_by VARCHAR(128),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT uq_reports_incident_version UNIQUE (incident_id, version)
);

-- 2. Indexes for fast lookups, status filtering, and chronological sorting
CREATE INDEX IF NOT EXISTS idx_reports_incident_id ON reports(incident_id);
CREATE INDEX IF NOT EXISTS idx_reports_status ON reports(status);
CREATE INDEX IF NOT EXISTS idx_reports_created_at ON reports(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_reports_incident_version ON reports(incident_id, version DESC);

-- 3. Row-Level Security (RLS) Configuration
ALTER TABLE reports ENABLE ROW LEVEL SECURITY;

-- Select policy: viewable by authenticated users and demo profiles
CREATE POLICY "reports_select_policy" ON reports
    FOR SELECT
    USING (true);

-- Mutation policy: responders and admins only
CREATE POLICY "reports_modify_policy" ON reports
    FOR ALL
    USING (
        current_setting('request.jwt.claims', true)::jsonb->>'role' IN ('responder', 'admin')
        OR current_user = 'postgres'
    );

