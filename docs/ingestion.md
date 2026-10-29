# SentinelOps Ingestion API & Webhook Specification

> **Status:** Authoritative  
> **Traceability:** Spec §14, §15, Appendix E.5, Appendix F.1  
> **Author:** Sai Krishnaa (Backend & Platform Lead)  

---

## 1. Overview

The SentinelOps ingestion subsystem provides secure, rate-limited, and payload-bounded REST endpoints for log ingestion, alert ingestion, deployment notifications, and cryptographic GitHub App webhooks.

---

## 2. Ingestion Endpoints

### 2.1 Structured Logs Ingestion
- **Route:** `POST /api/v1/telemetry/logs`
- **Authentication:** `X-Ingestion-Token` header.
- **Rate Limit:** 60 requests/minute per client/token.
- **Batch Limit:** Max 500 events (`INGEST_MAX_BATCH_EVENTS`).
- **Body Size Limit:** Max 1 MB (`INGEST_MAX_BODY_BYTES`); requests exceeding 1 MB return `413 Payload Too Large`.
- **Request Body:**
  ```json
  {
    "events": [
      {
        "service": "checkout-service",
        "level": "error",
        "message": "Payment provider timeout occurred",
        "timestamp": "2026-10-29T14:00:00Z",
        "correlationId": "req-12345"
      }
    ]
  }
  ```
- **Response (`200 OK`):**
  ```json
  {
    "accepted": 1,
    "rejected": 0,
    "duplicate": 0
  }
  ```

### 2.2 Alert Ingestion & Dynamic Incident Routing
- **Route:** `POST /api/v1/telemetry/alerts`
- **Authentication:** `X-Ingestion-Token` header.
- **Deduplication:** 5-minute sliding deduplication cache based on SHA-256 dedupe key. Repeated alerts link to the existing active incident without creating unbounded duplicate incidents.
- **Dynamic Routing:** When no active incident exists for the target service, a new incident is created automatically with matching severity.
- **Request Body:**
  ```json
  {
    "serviceName": "checkout-service",
    "ruleName": "HighErrorRate",
    "severity": "critical",
    "summary": "5xx error rate exceeded 15% threshold",
    "deduplicationKey": "checkout-service:HighErrorRate:critical"
  }
  ```
- **Response (`200 OK`):**
  ```json
  {
    "accepted": 1,
    "action": "created",
    "incidentId": "550e8400-e29b-41d4-a716-446655440001",
    "incidentNumber": "INC-0001"
  }
  ```

### 2.3 Deployment Change Events
- **Route:** `POST /api/v1/telemetry/deployments`
- **Authentication:** `X-Ingestion-Token` header.
- **Correlation:** Automatically attaches deployment commentary (`[Deployment Event] Version ...`) to active incident timelines on the service.
- **Request Body:**
  ```json
  {
    "serviceName": "checkout-service",
    "version": "v2.4.1",
    "commitSha": "c7a18f2",
    "repositoryName": "sentinelops/core-services",
    "status": "completed",
    "environment": "production"
  }
  ```

### 2.4 GitHub App Webhook Integration
- **Route:** `POST /api/v1/webhooks/github`
- **Signature Verification:** Validates `X-Hub-Signature-256` HMAC SHA-256 signature calculated over the *raw request body bytes* using `crypto.timingSafeEqual`.
- **Rejection Behavior:** Missing or invalid signatures immediately return `401 Unauthorized` before reading the body or executing database operations.
- **Idempotency:** Tracks `X-GitHub-Delivery` ID to reject or safely ignore re-deliveries.
- **Supported Events:** `push`, `workflow_run`, `deployment_status`, `ping`.

---

## 3. Sensitive Data Redaction Engine (Appendix F.1)

All log and alert payloads pass through the zero-dependency recursive redactor before storage:
- **Redaction Targets:**
  - JWT tokens (`eyJ...`)
  - AWS Access Keys (`AKIA...`)
  - GitHub Personal Access Tokens (`ghp_...`, `gho_...`)
  - Bearer tokens (`Bearer ...`)
  - Luhn-valid credit card numbers
  - Email addresses
  - Database connection strings (`postgres://...`)
  - Asymmetric private keys and certificate blocks (e.g., PKCS/OpenSSH private key headers)
  - Script injection tags (`<script>...`)
