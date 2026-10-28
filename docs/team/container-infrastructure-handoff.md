# SentinelOps — Local Compose Harness & Service Containers Handoff

> **From:** Sai Krishnaa (Backend & Platform Lead)  
> **To:** Shylesh Kumar (Frontend & Product Lead)  
> **Milestone:** Local Compose Harness & Service Containers  
> **Date:** 2026-10-28  
> **Status:** Authoritative — Complete & Ready for Reciprocal Peer Review  
> **Traceability:** Spec §4, §7, §24, §28, ADR-001, ADR-002, ADR-003, ADR-005, Appendix Q.3  

---

## 1. Executive Summary

This milestone delivers the **local multi-service container infrastructure and Docker Compose topology** for **Profile L (Complete Local Product)**, enabling reproducible local execution of the SentinelOps datastores, backend API gateway, and durable job worker.

All core platform invariants and container security standards have been implemented:
- **Multi-Stage Non-Root Dockerfiles:** Both the NestJS API (`services/api/Dockerfile`) and PostgreSQL worker (`services/worker/Dockerfile`) utilize multi-stage builds (`node:24-alpine`) and explicitly execute under the non-privileged `node` user (`USER node`).
- **Authoritative Datastores (Profile L):**
  - **PostgreSQL 16 Alpine:** Configured with named volume persistence (`postgres_data`), automated initial schema migration mounting (`./database/migrations:/docker-entrypoint-initdb.d:ro`), and `pg_isready` healthcheck probe.
  - **Redis 7 Alpine:** Configured with append-only file persistence (`--appendonly yes`), named volume (`redis_data`), and `redis-cli ping` healthcheck probe.
- **PostgreSQL Durable Queue Worker (`services/worker/`):**
  - Implements transactional queue polling using `FOR UPDATE SKIP LOCKED` against the `background_jobs` table.
  - Strictly follows **ADR-002 (Zero BullMQ)**: durable background tasks remain entirely within PostgreSQL ACID transactions without external queue engines.
  - Graceful shutdown handlers for `SIGTERM` and `SIGINT` allowing currently executing jobs to finish within a 5-second drain window.
  - Automatically respects execution profiles: active in Profile L (`WORKER_ENABLED=true`), disabled in Profile H (`WORKER_ENABLED=false`).
- **Compose Service Topology (`docker-compose.yml`):**
  - Declares service dependencies using `condition: service_healthy` so `api` and `worker` start only after PostgreSQL and Redis are fully ready.
  - Attaches all services to an isolated internal bridge network (`sentinelops-net`).
  - Strict zero-secrets enforcement with environment variable interpolation and safe defaults.

---

## 2. Container & Service Inventory

| Service | Container Name | Dockerfile / Image | Ports | Healthcheck | Purpose |
|---|---|---|---|---|---|
| **postgres** | `sentinelops-postgres` | `postgres:16-alpine` | `5432:5432` | `pg_isready -U postgres -d sentinelops` (5s) | Authoritative database, sequence generator, and durable queue store (ADR-001, ADR-002). |
| **redis** | `sentinelops-redis` | `redis:7-alpine` | `6379:6379` | `redis-cli ping` (5s) | Ephemeral cache and sliding-window rate limiting store (ADR-003). |
| **api** | `sentinelops-api` | `services/api/Dockerfile` | `3001:3001` | `wget http://localhost:3001/health/liveness` (10s) | NestJS REST API Gateway, RFC 7807 error filters, RBAC guards, and optimistic concurrency. |
| **worker** | `sentinelops-worker` | `services/worker/Dockerfile` | N/A (Internal) | Process lifecycle monitoring (SIGTERM graceful drain) | PostgreSQL durable queue worker polling with `FOR UPDATE SKIP LOCKED`. |

---

## 3. Local Execution Instructions (Profile L)

To start the local container topology with Docker Compose:

```bash
# 1. Start datastores and verify initial schema migrations
docker compose up -d postgres redis

# 2. Check healthcheck statuses
docker compose ps

# 3. Start full backend API and worker stack
docker compose up -d

# 4. View structured logs from durable queue worker
docker compose logs -f worker

# 5. Graceful shutdown of all containers
docker compose down
```

---

## 4. Guidance for Shylesh Kumar (Frontend Lead)

For the upcoming frontend containerization and demo fixtures milestone:
1. **Next.js Frontend Service (`web`):**
   Add a `web` service to `docker-compose.yml` pointing to `apps/web/Dockerfile`, mapping port `3000:3000`, and setting `NEXT_PUBLIC_API_BASE_URL=http://localhost:3001/api/v1`.
2. **Demo Target Microservices (`checkout`, `inventory`):**
   When adding the synthetic target services under `services/demo/`, connect them to `sentinelops-net` so the API and telemetry collectors can scrape them locally.
3. **Network Isolation:**
   All services communicate over the internal bridge network `sentinelops-net`. The API connects to Postgres via `postgres:5432` and Redis via `redis:6379`.

---

## 5. Automated Verification Results

The automated container infrastructure verification test suite (`tests/container-infrastructure-verification.test.mjs`) ran 14 tests across 5 suites with zero failures:

```
▶ Suite 1: Dockerfile Definitions & Non-Root Security Context
  ✔ services/api/Dockerfile must exist and use multi-stage build (1.4513ms)
  ✔ services/api/Dockerfile must enforce non-root execution and healthcheck (0.3945ms)
  ✔ services/worker/Dockerfile must exist and enforce non-root execution (0.4128ms)
✔ Suite 1: Dockerfile Definitions & Non-Root Security Context (4.0628ms)
▶ Suite 2: Docker Compose Topology & Profile L Configuration
  ✔ docker-compose.yml must exist and define Profile L core services (0.5522ms)
  ✔ postgres service must configure Alpine image, migration mount, and healthcheck (0.3577ms)
  ✔ redis service must configure Alpine image, appendonly mode, and healthcheck (0.2944ms)
  ✔ api and worker services must declare dependencies on healthy datastores (0.2987ms)
✔ Suite 2: Docker Compose Topology & Profile L Configuration (1.8343ms)
▶ Suite 3: Worker Process Implementation & Queue Invariants (ADR-002)
  ✔ services/worker/package.json must be configured as ES module with strip-types script (0.6735ms)
  ✔ WorkerService must adhere to ADR-002 (PostgreSQL SKIP LOCKED, Zero BullMQ) (0.3968ms)
  ✔ WorkerService can be instantiated and respects disabled status when WORKER_ENABLED=false (57.8346ms)
  ✔ WorkerService processes jobs with simulated remediation invariant (2.9838ms)
  ✔ Worker entrypoint must register SIGTERM and SIGINT signal handlers (0.5205ms)
✔ Suite 3: Worker Process Implementation & Queue Invariants (ADR-002) (62.7848ms)
▶ Suite 4: Scope Non-Interference
  ✔ Sai Krishnaa must not implement Shylesh Kumar scope (Next.js Dockerfile, demo services) (0.4774ms)
✔ Suite 4: Scope Non-Interference (0.6911ms)
▶ Suite 5: Zero Secrets Scan Across Container Infrastructure
  ✔ no sensitive secret keys, private credentials, or live passwords in container files (3.8014ms)
✔ Suite 5: Zero Secrets Scan Across Container Infrastructure (3.9862ms)
ℹ tests 14
ℹ suites 5
ℹ pass 14
ℹ fail 0
ℹ duration_ms 226.8005
```

Across all 7 monorepo test suites combined, **88 tests pass across 29 suites** with 0 failures and 0 warnings.

