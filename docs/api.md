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

