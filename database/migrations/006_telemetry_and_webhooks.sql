-- SentinelOps Telemetry Ingestion & Webhook Delivery Tracking Migration
-- Traceability: Spec §14, §15, Appendix E.5, Appendix F.1
-- Authors: Sai Krishnaa (Backend & Platform Lead)

-- 1. Telemetry Ingested Logs Table
CREATE TABLE IF NOT EXISTS telemetry_logs (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  service_id UUID REFERENCES services(id) ON DELETE CASCADE,
  service_name VARCHAR(64) NOT NULL,
  level VARCHAR(16) NOT NULL CHECK (level IN ('debug', 'info', 'warn', 'error', 'fatal')),
  timestamp TIMESTAMPTZ NOT NULL,
  message TEXT NOT NULL,
  correlation_id VARCHAR(64),
  trace_id VARCHAR(64),
  span_id VARCHAR(64),
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_telemetry_logs_service_time ON telemetry_logs(service_name, timestamp DESC);
CREATE INDEX IF NOT EXISTS idx_telemetry_logs_level ON telemetry_logs(level, timestamp DESC);
CREATE INDEX IF NOT EXISTS idx_telemetry_logs_correlation ON telemetry_logs(correlation_id) WHERE correlation_id IS NOT NULL;

-- 2. GitHub Webhook Delivery Tracking Table (Idempotency & Replay Protection)
CREATE TABLE IF NOT EXISTS github_deliveries (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  delivery_id VARCHAR(128) NOT NULL UNIQUE,
  event_type VARCHAR(64) NOT NULL,
  repository VARCHAR(255),
  sender VARCHAR(128),
  status VARCHAR(32) NOT NULL DEFAULT 'processed' CHECK (status IN ('processed', 'ignored', 'duplicate', 'failed')),
  payload JSONB NOT NULL DEFAULT '{}'::jsonb,
  processed_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_github_deliveries_id ON github_deliveries(delivery_id);

-- 3. Row-Level Security (RLS)
ALTER TABLE telemetry_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE github_deliveries ENABLE ROW LEVEL SECURITY;

-- Allow authenticated users to view logs
CREATE POLICY "Authenticated users can view telemetry logs"
  ON telemetry_logs FOR SELECT
  TO authenticated
  USING (true);

-- Allow service role full access
CREATE POLICY "Service role full access to telemetry logs"
  ON telemetry_logs FOR ALL
  TO service_role
  USING (true)
  WITH CHECK (true);

-- Allow service role full access to webhook deliveries
CREATE POLICY "Service role full access to github deliveries"
  ON github_deliveries FOR ALL
  TO service_role
  USING (true)
  WITH CHECK (true);

