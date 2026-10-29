# Team Handoff: Telemetry Ingestion, Alert Processing & GitHub App Webhooks

> **Author:** Sai Krishnaa (Backend & Platform Lead)  
> **Recipient:** Shylesh Kumar (Frontend & Product Lead)  
> **Topic:** OTLP/Ingestion Adapters, Sensitive Data Redactor, Alert Deduplication, and GitHub App Webhooks  

---

## 1. Overview of Delivered Scope

Sai Krishnaa has implemented and verified the backend ingestion pipeline for telemetry logs, alert routing, deployment change tracking, and GitHub App webhooks.

### Key Capabilities Implemented:
1. **Sensitive Data Redactor Engine (Spec Appendix F.1):**
   - High-performance recursive redactor in `@sentinelops/telemetry` masking JWTs, AWS access keys (`AKIA*`), GitHub tokens (`ghp_*`), Bearer tokens, emails, Luhn-valid credit card numbers, database connection strings, private keys, and script injection tags.
   - Applied automatically across all log and alert ingestion endpoints *before* persistence.
2. **Telemetry Ingestion Endpoints (`/api/v1/telemetry/*`):**
   - `POST /api/v1/telemetry/logs`: Supports log streaming with `X-Ingestion-Token` authentication, token rate limiting (60 req/min), batch limits (500 events max), body size limits (1MB max, returning 413 Payload Too Large on overflow), timestamp/severity normalization, and event hash deduplication.
   - `POST /api/v1/telemetry/alerts`: Alert ingestion with deduplication key hashing, automatic routing to active incidents (appending timeline commentary), or creating new incidents when no active incident exists.
   - `POST /api/v1/telemetry/deployments`: Ingests deployment events and automatically correlates them to active incident timelines.
3. **GitHub App Webhook Controller (`POST /api/v1/webhooks/github`):**
   - Timing-safe HMAC SHA-256 signature verification validating `X-Hub-Signature-256` against `GITHUB_WEBHOOK_SECRET` using raw request body bytes.
   - Idempotent delivery deduplication using `X-GitHub-Delivery` ID.
   - Event processing for `push` (deployment recording), `workflow_run` (alert triggering on build failure), `deployment_status`, and `ping`.

---

## 2. Updated Shared Contracts (`@sentinelops/contracts`)

The telemetry contract (`packages/contracts/src/telemetry.ts`) exports the following interfaces for Shylesh Kumar to consume:

```typescript
export type TelemetryLogLevel = 'debug' | 'info' | 'warn' | 'error' | 'fatal';

export interface TelemetryLogEntry {
  timestamp: string; // ISO-8601 UTC
  level: TelemetryLogLevel;
  service: string; // service slug (e.g., checkout-service)
  message: string;
  correlationId?: string;
  traceId?: string;
  spanId?: string;
  metadata?: Record<string, unknown>;
}

export interface IngestLogsDto {
  events: TelemetryLogEntry[];
}

export interface IngestLogsResponse {
  accepted: number;
  rejected: number;
  duplicate: number;
  errors?: string[];
}

export interface TelemetryAlertDto {
  source: string;
  ruleName: string;
  deduplicationKey: string;
  serviceName: string;
  severity: 'critical' | 'high' | 'medium' | 'low';
  summary: string;
  startedAt?: string;
  endedAt?: string;
  labels?: Record<string, string>;
  annotations?: Record<string, string>;
}

export interface IngestAlertResponse {
  accepted: number;
  action: 'linked' | 'created' | 'deduplicated';
  incidentId?: string;
  incidentNumber?: string;
  alertId?: string;
}

export interface TelemetryDeploymentDto {
  serviceName: string;
  environment: 'production' | 'staging' | 'development';
  version: string;
  commitSha: string;
  repositoryName: string;
  deployedBy?: string;
  status: 'started' | 'completed' | 'failed' | 'rolled_back';
  notes?: string;
  startedAt?: string;
  completedAt?: string;
}

export interface GitHubWebhookResponse {
  received: boolean;
  deliveryId: string;
  event: string;
  status: 'processed' | 'ignored' | 'duplicate';
  summary?: string;
}
```

---

## 3. Database Migration (`006_telemetry_and_webhooks.sql`)

- `telemetry_logs`: Ingested log entries with service index, level index, and correlation ID index.
- `github_deliveries`: Webhook delivery idempotency registry with unique constraint on `delivery_id`.
- RLS enabled with authenticated user read permissions and service role management.

---

## 4. Action Items for Shylesh Kumar (Frontend Lead)

1. **Synthetic Demo Scenario Picker & Triggers:**
   - Shylesh Kumar can build the scenario trigger controls and incident timeline presentation consuming `IngestAlertResponse` and `TelemetryDeploymentDto`.
2. **Fallback Fixtures for Profile H:**
   - Ensure synthetic scenarios include truthful `[SYNTHETIC SCENARIO]` badges.
3. **Telemetry & Timeline Visuals:**
   - Display deployment change events and alert triggers chronologically in the Incident Workspace timeline journal.

