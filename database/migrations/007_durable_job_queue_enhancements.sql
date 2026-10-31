-- SentinelOps Durable Background Job Queue Enhancements & Event Journal
-- Traceability: Spec Section 7, Section 13, Section 28, ADR-002
-- Authors: Sai Krishnaa (Backend & Platform Lead)

-- 1. Enhance background_jobs table with lease expiration and idempotency
ALTER TABLE background_jobs ADD COLUMN IF NOT EXISTS lease_expires_at TIMESTAMPTZ DEFAULT NULL;
ALTER TABLE background_jobs ADD COLUMN IF NOT EXISTS idempotency_key VARCHAR(128) DEFAULT NULL;
ALTER TABLE background_jobs ADD COLUMN IF NOT EXISTS incident_id UUID DEFAULT NULL;

-- Idempotency deduplication index (ignoring failed/cancelled to permit explicit user retry)
CREATE UNIQUE INDEX IF NOT EXISTS idx_background_jobs_idempotency
  ON background_jobs(idempotency_key)
  WHERE idempotency_key IS NOT NULL AND status IN ('queued', 'claimed', 'running', 'completed');

-- Index for stale lease reclamation
CREATE INDEX IF NOT EXISTS idx_background_jobs_lease_expiry
  ON background_jobs(status, lease_expires_at)
  WHERE status IN ('claimed', 'running');

-- 2. Job Events Journal Table (Append-only timeline of job state transitions)
CREATE TABLE IF NOT EXISTS job_events (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  job_id UUID NOT NULL REFERENCES background_jobs(id) ON DELETE CASCADE,
  sequence_number INTEGER NOT NULL,
  event_type VARCHAR(64) NOT NULL CHECK (event_type IN (
    'job.enqueued',
    'job.claimed',
    'job.heartbeat',
    'job.progress',
    'job.retried',
    'job.failed',
    'job.lease_recovered',
    'job.cancelled',
    'job.completed'
  )),
  payload JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Chronological index per job
CREATE INDEX IF NOT EXISTS idx_job_events_job_seq ON job_events(job_id, sequence_number ASC);

-- 3. Row-Level Security (RLS)
ALTER TABLE job_events ENABLE ROW LEVEL SECURITY;

-- Allow authenticated users to view job events
CREATE POLICY "Authenticated users can view job events"
  ON job_events FOR SELECT
  TO authenticated
  USING (true);

-- Allow service role full access
CREATE POLICY "Service role full access to job events"
  ON job_events FOR ALL
  TO service_role
  USING (true)
  WITH CHECK (true);

