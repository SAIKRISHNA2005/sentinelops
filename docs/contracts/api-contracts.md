# SentinelOps Typed API & Data Contracts Specification

> **Status:** Authoritative Architecture Contract  
> **Owning Teammate:** Sai Krishnaa (Backend & Platform Lead)  
> **Reviewing Teammate:** Shylesh Kumar (Frontend & Product Lead)  
> **Package Reference:** `@sentinelops/contracts` (`packages/contracts`)  
> **Last Updated:** 2026-10-28  

---

## 1. Overview & Contract-First Principles

This document specifies the authoritative data contracts, error envelopes, and synthetic scenario fixtures authored by Sai Krishnaa for consumption by Shylesh Kumar. Shylesh Kumar consumes these schemas to build Next.js UI workflows, typed API client functions, and scenario runners without waiting for backend API endpoints.

Any proposed alterations to these contracts require a formal pull request and reciprocal review between Sai Krishnaa and Shylesh Kumar.

---

## 2. Invariants & Conventions (Spec Appendix Q.3)

All endpoints, responses, and fixtures strictly adhere to the following invariants:
1. **Timestamp Format:** ISO-8601 UTC with explicit millisecond and `Z` designation (e.g. `2026-10-28T12:00:00.000Z`). Client-side clocks are never trusted for lease or expiration evaluation.
2. **Primary Identifiers:** Universally Unique Identifiers (UUID v4) for entity IDs (`id`, `serviceId`, `evidenceIds`).
3. **Human Incident Numbers:** Formatted strictly as `INC-\d{4}` (e.g. `INC-0001`). Generated sequentially by PostgreSQL database sequences, never by frontend or application logic.
4. **Optimistic Concurrency:** All mutable entities contain an integer `version` property starting at `1`. Client updates must supply `version`; if the version in the database is newer, the API responds with HTTP 409 Conflict.
5. **Environment Names:** Enforced lowercase strings: `'production' | 'staging' | 'development'`.
6. **Soft Deletion / Archival:** Entites are archived (`archivedAt`), never hard deleted.
7. **Honest Fixture Labeling:** Every synthetic or pre-seeded scenario entity contains `isFixture: true`.

---

## 3. Core Contract Schemas

### A. API Error Envelope (`ApiErrorResponse`)
Returned for all HTTP 4xx and 5xx responses:
```typescript
interface ApiErrorResponse {
  statusCode: number;
  error: string;
  code: ApiErrorCode;
  message: string;
  timestamp: string;      // ISO-8601 UTC
  path: string;
  correlationId: string; // UUID v4
  details?: FieldValidationError[];
}
```

### B. Health & Profile Check (`HealthCheckResponse`)
Endpoint: `GET /api/v1/health`
```typescript
interface HealthCheckResponse {
  status: 'ok' | 'degraded' | 'error';
  profile: 'hosted_fixture' | 'local_compose' | 'ec2_proof';
  version: string;
  timestamp: string;
  workerEnabled: boolean;
  components: {
    database: ComponentHealth;
    redis?: ComponentHealth;
    aiProvider?: ComponentHealth;
  };
}
```

### C. Incident Summary & Detail (`IncidentSummary`, `IncidentDetail`)
Endpoints: `GET /api/v1/incidents`, `GET /api/v1/incidents/:id`
```typescript
interface IncidentDetail {
  id: string;               // UUID v4
  incidentNumber: string;   // INC-\d{4}
  title: string;
  severity: 'critical' | 'high' | 'medium' | 'low';
  status: 'investigating' | 'identified' | 'mitigating' | 'resolved';
  environment: 'production' | 'staging' | 'development';
  serviceId: string;
  serviceName: string;
  version: number;
  isFixture: boolean;
  detectedAt: string;
  updatedAt: string;
  summary: string;
  rootCauseHypothesis?: string;
  affectedComponents: string[];
  evidenceIds: string[];
  remediationPlanId?: string;
  resolvedAt?: string;
  archivedAt?: string;
}
```

---

## 4. Test Fixtures Available for Frontend Consumption

The following ready-to-use fixtures are stored in `packages/contracts/fixtures/`:

| Fixture File | Contract Type | Description |
|---|---|---|
| `health-response.fixture.json` | `HealthCheckResponse` | Profile H health check response showing Render/Supabase status and cold-start state |
| `incident-bad-deployment.fixture.json` | `IncidentDetail` | Pre-seeded incident `INC-0001` (checkout service latency & 500 spike) |
| `scenario-list.fixture.json` | `ScenarioDefinition[]` | Catalog of 3 synthetic scenarios for interactive demo exploration |
| `api-error-409.fixture.json` | `ApiErrorResponse` | Concurrency version mismatch error demonstration |
| `api-error-404.fixture.json` | `ApiErrorResponse` | Resource not found error demonstration |

---

## 5. Frontend Integration Guide

To consume contracts and fixtures in Next.js frontend code:
```typescript
// Import contracts directly from workspace package
import type { IncidentDetail, HealthCheckResponse, ApiErrorResponse } from '@sentinelops/contracts';

// In local mock or test suites, load fixtures directly
import badDeploymentFixture from '@sentinelops/contracts/fixtures/incident-bad-deployment.fixture.json';
```
