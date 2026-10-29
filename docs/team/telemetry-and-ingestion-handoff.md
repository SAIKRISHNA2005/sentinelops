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


---

## 5. Frontend Deliverables Completed by Shylesh Kumar

Shylesh Kumar has implemented, verified, and integrated all frontend and product deliverables for this milestone:

### 1. Synthetic Demo Scenario Trigger Modal (`apps/web/components/scenarios/ScenarioTriggerModal.tsx`)
- Fully interactive modal exposing the 5 canonical failure modes from Spec §14.2:
  - `bad-canary-deployment`: Checkout Service (critical, 120s TTL).
  - `connection-pool-saturation`: Inventory Service (high, 180s TTL).
  - `database-deadlock`: Checkout Service (high, 90s TTL).
  - `dependency-latency-spike`: Checkout Service (critical, 240s TTL).
  - `auth-cert-expiry`: Auth Service (critical, 60s TTL).
- Truthful fixture notice: Prominent `[SYNTHETIC SCENARIO]` badges ensuring transparent demonstration in Profile H.
- Role-based authorization gating: Viewer role is strictly read-only with explanatory tooltip; Responder/Admin roles can trigger scenarios.

### 2. Admin Demo Environment Reset Modal (`apps/web/components/scenarios/DemoResetModal.tsx`)
- Destructive action guard requiring exact typed confirmation string (`RESET DEMO`).
- Strict Admin role check (`isAdmin`); Viewers and Responders are prevented from purging state.
- Purges ephemeral `demo_scenario_runs` and synthetic telemetry rows, restoring baseline fixtures.

### 3. Chronological Incident Timeline Cards (`apps/web/app/incidents/[id]/page.tsx`)
- Enhanced `TimelineEventCard` component rendering structured visual cards:
  - **Alert Events:** `ALERT` badge in deep rose, severity pill (`critical`, `high`, `medium`), rule name, and truthful `[SYNTHETIC SIGNAL]` pill.
  - **Deployment Events:** `DEPLOY` badge in cyan, monospace commit SHA chip (`commit:<sha>`), version pill, and author tag.
  - **Status Transitions & Assignments:** Distinct color-coded badges and border accents.
  - Pre-seeded fallback telemetry alert and deployment events in `FALLBACK_EVENTS` for Profile H cold-start and waking instances.

### 4. Navigation & Workspace Integration
- `apps/web/components/navigation/Navbar.tsx`: Integrated "Scenarios" launcher button and Admin-only "Reset" button.
- `apps/web/app/incidents/page.tsx`: Integrated "Trigger Demo Incident" button in the page header with live incident list re-fetching.

### 5. Verification & Test Evidence
- Production build: `pnpm --filter @sentinelops/web build` passed cleanly with all 7 static and dynamic pages generated.
- Test Suite: `tests/frontend-telemetry-and-scenarios-verification.test.mjs` (13 tests passing across 6 suites).
- Zero secrets detected across all newly introduced frontend components and contracts.
