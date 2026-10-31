# SentinelOps Post-Incident Report Generation & Evidence Export

> **Traceability:** Spec §6 Feature 10, §8, §9, §24.2, Appendix K, Appendix N.9  
> **Status:** Authoritative  
> **Authors:** Sai Krishnaa (Backend & Infrastructure Lead), Shylesh Kumar (Frontend Lead)  

---

## 1. Architecture & Design Principles

The SentinelOps reporting engine produces post-incident reports that combine deterministic telemetry evidence with structured narrative synthesis. It is governed by three architectural invariants:

1. **"Authoritative Facts are Immutable":**  
   The underlying incident metadata, chronological timeline, diagnostic tool outputs, remediation actions, and deterministic verification results are populated directly from the authoritative store (PostgreSQL) and telemetry sources. When an operator edits a report, they may refine the narrative markdown, executive summary, business impact statement, or follow-up action items. Any attempt to alter authoritative facts (incident numbers, timeline events, evidence IDs, or verification results) is rejected server-side.

2. **"Appendix K Canonical Shape":**  
   Every report is exported as either structured JSON strictly adhering to the canonical Appendix K specification or clean GitHub-flavored Markdown (GFM). The JSON export includes a mandatory `synthetic: true` disclosure banner when generated in demo or fixture mode.

3. **"Optimistic Concurrency Control":**  
   Reports include an integer `version` property. When submitting updates via `PUT /api/v1/reports/:id`, the client must supply the current version. Stale writes are rejected with `HTTP 409 Conflict`.

---

## 2. Report Data Structure (Appendix K)

```json
{
  "incident": {
    "number": "INC-0001",
    "title": "Connection Pool Exhaustion on checkout-api after v1.4.2 deployment",
    "severity": "SEV-2",
    "status": "RESOLVED",
    "service": "checkout-api",
    "environment": "demo",
    "createdAt": "2026-10-28T12:00:00.000Z",
    "resolvedAt": "2026-10-28T12:45:00.000Z"
  },
  "synthetic": true,
  "executiveSummary": "...",
  "impact": "...",
  "detection": {
    "source": "alert",
    "ruleName": "CheckoutHigh5xxRate"
  },
  "timeline": [
    {
      "at": "2026-10-28T12:00:00.000Z",
      "type": "alert_triggered",
      "source": "prometheus",
      "ref": "alert-inc-0001-01",
      "summary": "Alert CheckoutHigh5xxRate firing on checkout-api"
    }
  ],
  "hypotheses": [
    {
      "title": "Database connection pool saturation triggered by slow inventory queries",
      "confidence": 0.92,
      "confidenceLabel": "model-provided ranking score",
      "evidenceIds": ["ev-metric-db-pool-01", "ev-log-timeout-02"],
      "counterEvidenceIds": [],
      "nextChecks": ["Inspect pg_stat_activity query durations"]
    }
  ],
  "diagnostics": [
    {
      "tool": "query_prometheus_metrics",
      "at": "2026-10-28T12:05:00.000Z",
      "outcome": "ok"
    }
  ],
  "actions": [
    {
      "proposalId": "prop-inc-0001-01",
      "type": "restart_demo_service",
      "status": "SIMULATED",
      "approvedBy": "admin@sentinelops.dev",
      "executedAt": "2026-10-28T12:16:00.000Z",
      "mode": "simulate",
      "outcome": "Service restart simulated successfully; state reset in synthetic cache"
    }
  ],
  "verification": [
    {
      "result": "IMPROVED",
      "pre": { "errorRate": 0.142, "latencyP95Ms": 1420 },
      "post": { "errorRate": 0.008, "latencyP95Ms": 98 },
      "thresholds": { "errorRateCeiling": 0.05, "latencyP95CeilingMs": 300 }
    }
  ],
  "rootCauseStatus": "confirmed",
  "resolution": "Connection pool saturation cleared via simulated service restart and connection pool reset.",
  "followUps": [
    "Increase max_connections parameter in checkout-api database configuration",
    "Implement circuit breaker on inventory-api client to prevent query pileup"
  ],
  "limitations": [
    "Payment gateway external telemetry was unobserved during the first 10 minutes"
  ],
  "runbooks": [
    {
      "id": "SOP-003",
      "version": 1,
      "section": "mitigation"
    }
  ],
  "provider": {
    "used": "openrouter",
    "model": "anthropic/claude-3.5-sonnet",
    "fallbackPath": [],
    "aiStatus": "succeeded"
  }
}
```

---

## 3. REST API Endpoints

### 3.1 Get Incident Report Export
- **Path:** `GET /api/v1/incidents/:id/report?format=json|md`
- **Access:** Public read-only in demo mode (with prominent synthetic disclosure banner).
- **Response Headers:**
  - `Content-Type: application/json; charset=utf-8` (for `format=json`)
  - `Content-Type: text/markdown; charset=utf-8` (for `format=md`)
  - `Content-Disposition: attachment; filename="<INCIDENT_NUMBER>-report.<ext>"`

### 3.2 Generate Incident Report
- **Path:** `POST /api/v1/incidents/:id/reports/generate`
- **Access:** `responder` or `admin` role required. `viewer` role receives `HTTP 403 Forbidden`.
- **Response:** `201 Created` with newly generated `ReportRecord`.

### 3.3 List Incident Reports (Paginated)
- **Path:** `GET /api/v1/incidents/:id/reports?page=1&limit=20`
- **Access:** Authenticated users.
- **Response:** `PaginatedResponse<ReportRecord>` with `PaginationMeta`.

### 3.4 List Global Reports
- **Path:** `GET /api/v1/reports?status=draft|final|archived&page=1&limit=20`
- **Access:** Authenticated users.
- **Response:** `PaginatedResponse<ReportRecord>`.

### 3.5 Update Report Narrative
- **Path:** `PUT /api/v1/reports/:id`
- **Access:** `responder` or `admin` role required.
- **Payload:** `UpdateReportNarrativeDto` (requires `version` for optimistic locking).
- **Validation:** Modifies editable narrative fields only; rejects stale writes with `HTTP 409 Conflict`.

### 3.6 Secure Evidence Download
- **Path:** `GET /api/v1/evidence/:id/download?format=json|raw`
- **Access:** `responder` or `admin` role required. `viewer` role receives `HTTP 403 Forbidden`.
- **Security:** Strict path traversal sanitization (rejects `..`, `/`, `\`, null bytes, and shell characters).
- **Response:** Sanitized evidence payload with checksum and audit trail record.

