-- =============================================================================
-- Migration 008: Runbooks, Versioned SOPs, Remediation State Machine & Verification
-- Spec §6 (Features 7, 8, 9, 11), Appendix B.2, B.5, Appendix C, ADR-006
-- =============================================================================

-- 1. Runbook Schema Enhancements
ALTER TABLE runbooks ADD COLUMN IF NOT EXISTS slug VARCHAR(255);
ALTER TABLE runbooks ADD COLUMN IF NOT EXISTS error_signature VARCHAR(64);
CREATE INDEX IF NOT EXISTS idx_runbooks_error_signature ON runbooks(error_signature);
CREATE INDEX IF NOT EXISTS idx_runbooks_status ON runbooks(status) WHERE archived_at IS NULL;

-- 2. Runbook Versions Search Vector Trigger
ALTER TABLE runbook_versions ADD COLUMN IF NOT EXISTS error_signature VARCHAR(64);

CREATE OR REPLACE FUNCTION update_runbook_version_search_vector()
RETURNS TRIGGER AS $$
BEGIN
  NEW.search_vector := to_tsvector('english', COALESCE(NEW.title, '') || ' ' || COALESCE(NEW.content, ''));
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_runbook_version_search ON runbook_versions;
CREATE TRIGGER trg_runbook_version_search
  BEFORE INSERT OR UPDATE ON runbook_versions
  FOR EACH ROW EXECUTE FUNCTION update_runbook_version_search_vector();

-- 3. Remediation Proposals State Machine Enhancements (Appendix B.2)
ALTER TABLE remediation_proposals DROP CONSTRAINT IF EXISTS remediation_proposals_status_check;
ALTER TABLE remediation_proposals ADD CONSTRAINT remediation_proposals_status_check
  CHECK (status IN ('proposed', 'pending_approval', 'approved', 'executing', 'succeeded', 'failed', 'simulated', 'rejected', 'cancelled', 'expired'));

ALTER TABLE remediation_proposals ADD COLUMN IF NOT EXISTS rationale TEXT NOT NULL DEFAULT '';
ALTER TABLE remediation_proposals ADD COLUMN IF NOT EXISTS expected_outcome TEXT NOT NULL DEFAULT '';
ALTER TABLE remediation_proposals ADD COLUMN IF NOT EXISTS params_hash VARCHAR(64) NOT NULL DEFAULT '';
ALTER TABLE remediation_proposals ADD COLUMN IF NOT EXISTS target_environment VARCHAR(64) NOT NULL DEFAULT 'demo';
ALTER TABLE remediation_proposals ADD COLUMN IF NOT EXISTS executed_at TIMESTAMPTZ DEFAULT NULL;
ALTER TABLE remediation_proposals ADD COLUMN IF NOT EXISTS executed_by VARCHAR(64) DEFAULT NULL;

CREATE INDEX IF NOT EXISTS idx_remediation_proposals_incident ON remediation_proposals(incident_id, status);
CREATE INDEX IF NOT EXISTS idx_remediation_proposals_expires ON remediation_proposals(expires_at);

-- 4. Approvals Schema Binding & Cryptographic Parameters Hash
ALTER TABLE approvals ADD COLUMN IF NOT EXISTS params_hash VARCHAR(64) NOT NULL DEFAULT '';
ALTER TABLE approvals ADD COLUMN IF NOT EXISTS target_service VARCHAR(128) NOT NULL DEFAULT '';
ALTER TABLE approvals ADD COLUMN IF NOT EXISTS preconditions_snapshot JSONB NOT NULL DEFAULT '{}'::jsonb;
ALTER TABLE approvals ADD COLUMN IF NOT EXISTS expires_at TIMESTAMPTZ NOT NULL DEFAULT (NOW() + INTERVAL '120 minutes');

-- 5. Verification Results Table Enhancements (Appendix B.5, Feature 9)
ALTER TABLE verification_results ADD COLUMN IF NOT EXISTS proposal_id UUID REFERENCES remediation_proposals(id) ON DELETE CASCADE;
ALTER TABLE verification_results ADD COLUMN IF NOT EXISTS incident_id UUID REFERENCES incidents(id) ON DELETE CASCADE;
ALTER TABLE verification_results ADD COLUMN IF NOT EXISTS outcome VARCHAR(16) DEFAULT 'UNKNOWN' CHECK (outcome IN ('IMPROVED', 'NOT_IMPROVED', 'UNKNOWN'));
ALTER TABLE verification_results ADD COLUMN IF NOT EXISTS pre_measurements JSONB NOT NULL DEFAULT '{}'::jsonb;
ALTER TABLE verification_results ADD COLUMN IF NOT EXISTS post_measurements JSONB NOT NULL DEFAULT '{}'::jsonb;
ALTER TABLE verification_results ADD COLUMN IF NOT EXISTS thresholds JSONB NOT NULL DEFAULT '{}'::jsonb;
ALTER TABLE verification_results ADD COLUMN IF NOT EXISTS sample_count INTEGER NOT NULL DEFAULT 3;
ALTER TABLE verification_results ADD COLUMN IF NOT EXISTS explanation TEXT NOT NULL DEFAULT '';
ALTER TABLE verification_results ADD COLUMN IF NOT EXISTS evaluated_at TIMESTAMPTZ NOT NULL DEFAULT NOW();
ALTER TABLE verification_results ADD COLUMN IF NOT EXISTS is_conclusive BOOLEAN NOT NULL DEFAULT true;

-- 6. Incident Error Signature Index for Similar Incidents Retrieval (Feature 11)
ALTER TABLE incidents ADD COLUMN IF NOT EXISTS error_signature VARCHAR(64);
CREATE INDEX IF NOT EXISTS idx_incidents_error_signature ON incidents(error_signature);
CREATE INDEX IF NOT EXISTS idx_incidents_similarity_lookup ON incidents(service_name, error_signature, status);

