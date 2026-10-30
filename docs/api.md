# SentinelOps — REST API Specification

> **Base URL:** `/api/v1`  
> **Traceability:** Spec §6, §17, Appendix D  
> **Authors:** Sai Krishnaa (Backend Lead) & Shylesh Kumar (Frontend Lead)  

---

## 1. Services Catalog Endpoints

### List Services
```http
GET /api/v1/services?includeArchived=false&tier=tier-1
```
- **Query Parameters:**
  - `includeArchived` (boolean, optional): Include soft-deleted services. Default `false`.
  - `tier` (string, optional): Filter by service criticality (`tier-1`, `tier-2`, `tier-3`).
- **Response (200 OK):**
```json
[
  {
    "id": "770e8400-e29b-41d4-a716-446655440001",
    "name": "checkout-service",
    "tier": "tier-1",
    "environment": "production",
    "repositoryName": "org/checkout-service",
    "repositoryUrl": "https://github.com/org/checkout-service",
    "description": "Core checkout processing and cart billing service",
    "dependencies": ["inventory-service", "payment-gateway"],
    "version": 1,
    "createdAt": "2026-10-28T00:00:00.000Z",
    "updatedAt": "2026-10-28T00:00:00.000Z"
  }
]
```

### Create Service
```http
POST /api/v1/services
Content-Type: application/json
Authorization: Bearer <token>
Idempotency-Key: <uuid>
```
- **Request Body:**
```json
{
  "name": "inventory-service",
  "tier": "tier-1",
  "environment": "production",
  "repositoryName": "org/inventory-service",
  "repositoryUrl": "https://github.com/org/inventory-service",
  "description": "Real-time stock reservation and warehouse tracking",
  "dependencies": []
}
```

### Soft-Delete Service
```http
DELETE /api/v1/services/:id
Authorization: Bearer <admin-token>
```
- **Response (200 OK):** Sets `archivedAt = CURRENT_TIMESTAMP`. Preserves referential integrity for historical incidents.

---

## 2. Incidents & State Machine Endpoints

### List Incidents
```http
GET /api/v1/incidents?status=open&severity=p1&cursor=...&limit=25
```
- **Query Parameters:**
  - `status`: `open`, `acknowledged`, `investigating`, `identified`, `mitigating`, `resolved`
  - `severity`: `p1`, `p2`, `p3`, `p4`
  - `serviceId`: UUID v4
  - `cursor`: Keyset pagination cursor (base64 encoded)

### State Machine Transition
```http
POST /api/v1/incidents/:id/transition
Content-Type: application/json
Authorization: Bearer <token>
Idempotency-Key: <uuid>
```
- **Request Body (Resolve):**
```json
{
  "toStatus": "resolved",
  "version": 2,
  "resolutionSummary": "Rolled back bad canary deployment SHA d3b07384. Error rates normalized below 0.05%."
}
```
- **Request Body (Reopen):**
```json
{
  "toStatus": "open",
  "version": 3,
  "reason": "Elevated 504 Gateway Timeouts reappeared following database connection pool saturation."
}
```

### Assign Incident
```http
POST /api/v1/incidents/:id/assign
Content-Type: application/json
```
```json
{
  "assigneeId": "usr-002",
  "assigneeName": "Alex Chen (SRE)",
  "version": 3
}
```

### Add Comment / Timeline Note
```http
POST /api/v1/incidents/:id/comments
Content-Type: application/json
```
```json
{
  "comment": "Identified connection pool exhaustion in pgbouncer logs. Applying temporary max connection bump."
}
```

### Query Timeline Events
```http
GET /api/v1/incidents/:id/events
```
- **Response (200 OK):**
```json
[
  {
    "id": "ev-001",
    "incidentId": "d3b07384-d113-494a-a716-446655440000",
    "type": "status_change",
    "actor": "Alex Chen (SRE)",
    "description": "Transitioned status from open to acknowledged",
    "createdAt": "2026-10-28T02:05:00.000Z"
  }
]
```



---

## 3. Telemetry Ingestion Endpoints

### Ingest Structured Logs
```http
POST /api/v1/telemetry/logs
Content-Type: application/json
X-Ingestion-Token: <token>
```
- **Constraints:** Max 500 events per batch; max 1MB body size (returns 413 Payload Too Large if exceeded); rate limit 60 req/min per token.
- **Request Body:**
```json
{
  "events": [
    {
      "timestamp": "2026-10-29T12:00:00.000Z",
      "level": "error",
      "service": "checkout-service",
      "message": "Payment gateway timeout after 5000ms",
      "correlationId": "req-987654"
    }
  ]
}
```
- **Response (200 OK):**
```json
{
  "accepted": 1,
  "rejected": 0,
  "duplicate": 0
}
```

### Ingest Telemetry Alert
```http
POST /api/v1/telemetry/alerts
Content-Type: application/json
X-Ingestion-Token: <token>
```
- **Request Body:**
```json
{
  "source": "prometheus",
  "ruleName": "HighErrorRate",
  "deduplicationKey": "checkout-service:HighErrorRate:critical",
  "serviceName": "checkout-service",
  "severity": "critical",
  "summary": "5xx error rate exceeded 10% threshold"
}
```
- **Response (200 OK):**
```json
{
  "accepted": 1,
  "action": "linked",
  "alertId": "a1b2c3d4-e5f6-4a7b-8c9d-0e1f2a3b4c5d",
  "incidentId": "d3b07384-d113-494a-a716-446655440000",
  "incidentNumber": "INC-0001"
}
```

### Ingest Deployment Event
```http
POST /api/v1/telemetry/deployments
Content-Type: application/json
X-Ingestion-Token: <token>
```
- **Request Body:**
```json
{
  "serviceName": "checkout-service",
  "environment": "production",
  "version": "v1.4.0",
  "commitSha": "e944b78994514210a44655440000000000000000",
  "repositoryName": "org/checkout-service",
  "deployedBy": "ci-bot",
  "status": "completed"
}
```

---

## 4. GitHub App Webhooks

### GitHub Webhook Ingest
```http
POST /api/v1/webhooks/github
Content-Type: application/json
X-Hub-Signature-256: sha256=<hmac-sha256-hex>
X-GitHub-Delivery: <delivery-uuid>
X-GitHub-Event: <event-type>
```
- **Security:** Verifies `X-Hub-Signature-256` against `GITHUB_WEBHOOK_SECRET` using timing-safe comparison on raw request bytes. Rejects missing or invalid signatures with 401 Unauthorized.
- **Idempotency:** Tracks `X-GitHub-Delivery` ID; replayed deliveries safely return duplicate acknowledgement without re-processing.
- **Response (200 OK):**
```json
{
  "received": true,
  "deliveryId": "38a37542-a716-4466-9999-000011112222",
  "event": "push",
  "status": "processed",
  "summary": "Push event for checkout-service@e944b78 ingested."
}
```


---

## 5. Evidence Correlation & Source Lookup Endpoints

### Preview Incident Evidence Package
```http
POST /api/v1/incidents/:id/evidence-preview
Content-Type: application/json
Authorization: Bearer <responder-token>
Idempotency-Key: <uuid>
```
- **RBAC:** Responder or Admin role required. Viewer role rejected with 403 Forbidden.
- **Request Body (optional parameters):**
```json
{
  "serviceName": "checkout",
  "environment": "production",
  "incidentNumber": "INC-0001",
  "incidentStartTime": "2026-10-28T14:00:00Z",
  "timeWindowMinutesBefore": 30,
  "timeWindowMinutesAfter": 30
}
```
- **Response (200 OK):**
```json
{
  "incidentId": "d3b07384-d113-494a-a716-446655440000",
  "incidentNumber": "INC-0001",
  "serviceName": "checkout",
  "environment": "production",
  "timeWindow": {
    "start": "2026-10-28T13:30:00.000Z",
    "end": "2026-10-28T14:30:00.000Z"
  },
  "items": [
    {
      "id": "ev-sig-a1b2c3d4e5f6",
      "incidentId": "d3b07384-d113-494a-a716-446655440000",
      "source": "logs",
      "title": "Error Group: PaymentGatewayTimeout [a1b2c3d4e5f6]",
      "summary": "15 occurrences of PaymentGatewayTimeout in checkout",
      "timestamp": "2026-10-28T14:10:00.000Z",
      "signature": "a1b2c3d4e5f6",
      "score": 0.88,
      "scoreComponents": {
        "timeProximity": 0.95,
        "serviceRelationship": 1.0,
        "severity": 1.0,
        "signatureNovelty": 1.0,
        "finalScore": 0.88
      },
      "confidence": "high",
      "correlationVsCausation": "suspected_trigger",
      "payload": {}
    }
  ],
  "sourceBreakdown": {
    "metricsCount": 2,
    "logsCount": 3,
    "deploymentsCount": 1,
    "sourceSnippetsCount": 1
  },
  "diagnosticFinding": {
    "scenario": "error_spike_after_deployment",
    "title": "Elevated Error Rate Correlated with Recent Deployment",
    "summary": "Service \"checkout\" encountered an error rate spike reaching 12.5% shortly following deployment v2.4.1.",
    "suspectedCause": "Deployment v2.4.1 introduced breaking changes or regression in checkout.",
    "recommendedAction": "Evaluate roll-back of deployment v2.4.1 to restore service stability.",
    "confidence": 0.92,
    "evidenceItemIds": ["ev-sig-a1b2c3d4e5f6"],
    "dataQualityFlags": []
  },
  "generatedAt": "2026-10-28T14:31:00.000Z"
}
```

### Query Bounded Service Metrics
```http
GET /api/v1/services/:id/metrics?metricType=error_rate&window=5m&startTime=...&endTime=...
```
- **Allowlisted Metrics:** `error_rate`, `latency_p95`, `request_rate`, `dependency_failure_rate`, `dependency_latency_p95`, `queue_depth`.
- **Response (200 OK):**
```json
{
  "service": "checkout",
  "environment": "production",
  "metricType": "error_rate",
  "window": "5m",
  "unit": "%",
  "points": [
    { "timestamp": "2026-10-28T14:00:00.000Z", "value": 0.2 },
    { "timestamp": "2026-10-28T14:05:00.000Z", "value": 8.4 }
  ],
  "source": "fixture"
}
```

### Query Bounded Service Logs
```http
GET /api/v1/services/:id/logs?limit=50&level=error&textFilter=timeout
```
- **Response (200 OK):** Array of `LogEntry` records with normalized `signature` hashes.

### Read-Only Exact-SHA Code Snippet Lookup
```http
GET /api/v1/evidence/source-lookup?serviceName=checkout&commitSha=a1b2c3d4e5f6a1b2c3d4e5f6a1b2c3d4e5f6a1b2&filePath=services/demo/src/checkout.service.ts&lineNumber=88&windowSize=10
```
- **Response (200 OK — Found):**
```json
{
  "repository": "SAIKRISHNA2005/sentinelops",
  "commitSha": "a1b2c3d4e5f6a1b2c3d4e5f6a1b2c3d4e5f6a1b2",
  "filePath": "services/demo/src/checkout.service.ts",
  "targetLine": 88,
  "startLine": 78,
  "endLine": 98,
  "lines": [
    { "lineNumber": 87, "content": "    try {", "isTarget": false },
    { "lineNumber": 88, "content": "      await this.pool.connect();", "isTarget": true },
    { "lineNumber": 89, "content": "    } catch (err) {", "isTarget": false }
  ],
  "retrievedAt": "2026-10-28T14:31:00.000Z",
  "source": "github_api",
  "confidence": "exact_sha"
}
```
- **Response (200 OK — Degraded / Source Unavailable):**
```json
{
  "status": "unavailable",
  "reason": "missing_file",
  "source": "github_source_lookup",
  "message": "File \"services/demo/src/checkout.service.ts\" could not be located in repository at revision a1b2c3d.",
  "timestamp": "2026-10-28T14:31:00.000Z",
  "limitations": "File might have been moved, renamed, or deleted in the specified commit."
}
```
