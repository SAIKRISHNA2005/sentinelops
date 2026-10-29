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
