# SentinelOps — Frontend Containerization & Demo Services Handoff

> **From:** Shylesh Kumar (Frontend & Product Lead)  
> **To:** Sai Krishnaa (Backend & Platform Lead)  
> **Milestone:** Frontend Containerization & Demo Service Infrastructure  
> **Date:** 2026-10-28  
> **Status:** Authoritative — Complete & Ready for Reciprocal Peer Review  
> **Traceability:** Spec §4, §6, §7, §8, §10, §18, §24, §28, Profile L Architecture  

---

## 1. Executive Summary

This milestone delivers the **Next.js 15 App Router production containerization**, the **synthetic target microservice fixtures** (`checkout`, `inventory`, `notifications`), and the **observability dashboard configuration templates**, completing the full local Docker Compose orchestration for **Profile L (Complete Local Product)**.

All frontend and demo service deliverables have been implemented, tested, and integrated:
- **Next.js 15 App Router Dockerfile (`apps/web/Dockerfile`):** Multi-stage build (`node:24-alpine`) utilizing `output: 'standalone'` optimization (`next.config.mjs`), non-root execution context (`USER node`), and container liveness check on port 3000.
- **Synthetic Target Microservices (`services/demo/`):**
  - **`checkout` (Port 4001):** Simulates high-throughput e-commerce checkout traffic with a synthetic failure endpoint (`GET /api/v1/checkout/simulate-failure`) triggering the **INC-0001 Redis cache exhaustion** scenario.
  - **`inventory` (Port 4002):** Simulates catalog lookups and warehouse inventory reservations with a synthetic failure endpoint (`GET /api/v1/inventory/simulate-failure`) triggering the **INC-0002 PostgreSQL pool starvation** scenario.
  - **`notifications` (Port 4003):** Simulates transactional alert dispatching with synthetic webhook timeout simulation.
  - Each demo service features an isolated multi-stage Dockerfile, non-root user (`USER node`), and container healthcheck probe.
- **Local Compose Topology Integration (`docker-compose.yml`):**
  - Attached `web`, `demo-checkout`, `demo-inventory`, and `demo-notifications` to the internal bridge network `sentinelops-net`.
  - Configured startup dependency so `web` only launches after `api` reports healthy.
- **Observability & Developer Documentation:**
  - **Grafana Dashboard Template (`telemetry/dashboards/sentinelops-overview.json`):** Pre-built operations console dashboard tracking service health, active incidents by severity, mean time to triage (MTTT), durable queue depth, and Redis eviction pressure.
  - **Docker Quickstart Guide (`docs/docker.md`):** Complete guide covering startup commands, port maps, fault injection triggers, and WSL2 resource sizing recommendations.

---

## 2. Updated Compose Service Inventory

| Service | Container Name | Local Port | Healthcheck | Purpose |
|---|---|---|---|---|
| **web** | `sentinelops-web` | `3000:3000` | `http://localhost:3000/` (10s) | Next.js 15+ App Router operations console. |
| **api** | `sentinelops-api` | `3001:3001` | `http://localhost:3001/health/liveness` (10s) | NestJS REST API Gateway with RFC 7807 problem details. |
| **worker** | `sentinelops-worker` | N/A (Internal) | Process lifecycle monitoring | PostgreSQL durable queue worker polling with `FOR UPDATE SKIP LOCKED`. |
| **postgres** | `sentinelops-postgres` | `5432:5432` | `pg_isready -U postgres -d sentinelops` (5s) | Authoritative database and durable queue storage (ADR-001, ADR-002). |
| **redis** | `sentinelops-redis` | `6379:6379` | `redis-cli ping` (5s) | Ephemeral cache and sliding-window rate limiting store (ADR-003). |
| **demo-checkout** | `sentinelops-demo-checkout` | `4001:4001` | `http://localhost:4001/health` (10s) | Synthetic checkout service (triggers INC-0001 Redis cache failure). |
| **demo-inventory** | `sentinelops-demo-inventory` | `4002:4002` | `http://localhost:4002/health` (10s) | Synthetic inventory service (triggers INC-0002 pool starvation). |
| **demo-notifications** | `sentinelops-demo-notifications` | `4003:4003` | `http://localhost:4003/health` (10s) | Synthetic notification dispatcher service. |

---

## 3. Integration Verification with Backend API

The frontend container and demo microservices directly harmonize with the backend infrastructure delivered by Sai Krishnaa:
1. **Network Communication:** The Next.js frontend connects internally to `http://api:3001/api/v1` over `sentinelops-net`, with browser client calls directed to the mapped host port `http://localhost:3001/api/v1`.
2. **Deterministic Boot Sequencing:** `web` uses `depends_on: { api: { condition: service_healthy } }` so the console UI never boots against an unready API.
3. **Storyboard Fault Scenarios:** The synthetic demo failure endpoints allow testing automated triage workflows by simulating real latency spikes and downstream error codes without modifying live infrastructure.

---

## 4. Test Suite Execution Output

The automated frontend containers verification test suite (`tests/frontend-containers-verification.test.mjs`) ran 14 tests across 5 suites with zero failures:

```
▶ Suite 1: Next.js Frontend Dockerfile & Standalone Build
  ✔ apps/web/Dockerfile must exist and use multi-stage build (1.9779ms)
  ✔ apps/web/Dockerfile must enforce non-root execution and healthcheck (0.5534ms)
  ✔ apps/web/next.config.mjs must configure standalone output (0.6245ms)
✔ Suite 1: Next.js Frontend Dockerfile & Standalone Build (4.925ms)
▶ Suite 2: Synthetic Demo Microservices Architecture & Health Endpoints
  ✔ all 3 demo microservices must have package.json, tsconfig.json, Dockerfile, and main.ts (1.5647ms)
  ✔ demo Dockerfiles must enforce non-root execution and healthchecks (0.8577ms)
  ✔ checkout demo service must respond with health and simulated failure details (197.3131ms)
  ✔ inventory demo service must respond with health and simulated pool starvation details (24.5802ms)
  ✔ notifications demo service must respond with health probe (11.8325ms)
✔ Suite 2: Synthetic Demo Microservices Architecture & Health Endpoints (236.9598ms)
▶ Suite 3: Local Compose Multi-Service Integration
  ✔ docker-compose.yml must integrate web operations console (0.2042ms)
  ✔ docker-compose.yml must integrate all 3 synthetic demo services (0.168ms)
  ✔ all frontend and demo services must attach to sentinelops-net network (0.116ms)
✔ Suite 3: Local Compose Multi-Service Integration (0.6582ms)
▶ Suite 4: Observability Dashboard & Quickstart Documentation
  ✔ sentinelops-overview.json must be a valid Grafana dashboard template with required panels (0.7448ms)
  ✔ docs/docker.md must document service port mapping, quickstart commands, and WSL2 sizing (0.4778ms)
✔ Suite 4: Observability Dashboard & Quickstart Documentation (1.334ms)
▶ Suite 5: Zero Secrets Scan Across Frontend Container Artifacts
  ✔ no sensitive secret keys, private credentials, or live passwords in frontend container files (4.1691ms)
✔ Suite 5: Zero Secrets Scan Across Frontend Container Artifacts (4.338ms)
ℹ tests 14
ℹ suites 5
ℹ pass 14
ℹ fail 0
ℹ duration_ms 386.2625
```

Across all 8 monorepo test suites combined, **102 tests pass across 34 suites** with 0 failures and 0 warnings.

