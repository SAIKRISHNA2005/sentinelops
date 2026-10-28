# SentinelOps — Docker Architecture & Local Compose Guide

> **Document Status:** Authoritative Local Development & Container Reference  
> **Traceability:** Spec §4, §7, §8, §10, §18, §24, §28, Profile L Architecture  
> **Authors:** Shylesh Kumar (Frontend & Product Lead) & Sai Krishnaa (Backend & Platform Lead)  
> **Last Updated:** 2026-10-28  

---

## 1. Overview & Execution Profile L

SentinelOps provides a complete, multi-container local product environment (**Profile L**) orchestrating the frontend console, backend API gateway, durable background queue worker, synthetic target microservices, and authoritative datastores.

All containers adhere to modern security and reliability standards:
- **Multi-Stage Builds:** Node.js 24 Alpine base images with minimal runtime attack surface.
- **Non-Root Execution:** All application containers execute explicitly under the non-privileged `node` user (`USER node`, UID 1000).
- **Healthcheck Probes:** Every service defines a container liveness check. Dependent services use `condition: service_healthy` to guarantee deterministic boot ordering.
- **Isolated Bridge Network:** All internal communication is restricted to the private bridge network `sentinelops-net`.
- **Zero Secrets in Images:** All environment variables use safe default placeholders; sensitive credentials are never baked into Docker image layers.

---

## 2. Service Inventory & Port Mapping

| Service | Container Name | Local Port | Health Endpoint | Description |
|---|---|---|---|---|
| **web** | `sentinelops-web` | `3000:3000` | `http://localhost:3000/` | Next.js 15+ App Router operations console. |
| **api** | `sentinelops-api` | `3001:3001` | `http://localhost:3001/health/liveness` | NestJS REST API Gateway with RFC 7807 problem details. |
| **worker** | `sentinelops-worker` | N/A (Internal) | Process lifecycle monitoring | PostgreSQL durable queue worker polling with `FOR UPDATE SKIP LOCKED`. |
| **postgres** | `sentinelops-postgres` | `5432:5432` | `pg_isready -U postgres -d sentinelops` | Authoritative datastore & durable queue storage (ADR-001, ADR-002). |
| **redis** | `sentinelops-redis` | `6379:6379` | `redis-cli ping` | Ephemeral cache & sliding-window rate limiting (ADR-003). |
| **demo-checkout** | `sentinelops-demo-checkout` | `4001:4001` | `http://localhost:4001/health` | Synthetic checkout service (simulates INC-0001 cache failure). |
| **demo-inventory** | `sentinelops-demo-inventory` | `4002:4002` | `http://localhost:4002/health` | Synthetic inventory service (simulates INC-0002 pool starvation). |
| **demo-notifications** | `sentinelops-demo-notifications` | `4003:4003` | `http://localhost:4003/health` | Synthetic notification dispatcher service. |

---

## 3. Developer Quickstart

### Prerequisites
- Docker Desktop with WSL2 backend (Windows) or Docker Engine (Linux/macOS).
- Recommended: Minimum 4 GB RAM allocated to Docker.

### Startup Commands

```bash
# 1. Start core datastores first and verify automated database migrations
docker compose up -d postgres redis

# 2. Verify datastores are healthy
docker compose ps

# 3. Start full application stack (Web, API, Worker, Demo Services)
docker compose up -d

# 4. View container statuses
docker compose ps

# 5. Follow live logs across services
docker compose logs -f

# 6. Gracefully shut down containers (preserves volume data)
docker compose down
```

---

## 4. Synthetic Fault Injection for Demo Walkthroughs

To test automated incident triage and remediation simulations from the 10-screen storyboard, you can trigger synthetic faults directly on the demo microservices:

- **Simulate Redis Eviction Failure (INC-0001):**
  ```bash
  curl http://localhost:4001/api/v1/checkout/simulate-failure
  ```
- **Simulate Database Pool Starvation (INC-0002):**
  ```bash
  curl http://localhost:4002/api/v1/inventory/simulate-failure
  ```
- **Simulate Webhook Gateway Timeout:**
  ```bash
  curl http://localhost:4003/api/v1/notifications/simulate-failure
  ```

---

## 5. Troubleshooting & Resource Sizing

- **WSL2 Docker Memory Limits:** If Docker containers fail with OOM errors on Windows, create or edit `%USERPROFILE%\.wslconfig` and allocate at least 4 GB memory:
  ```ini
  [wsl2]
  memory=4GB
  processors=4
  ```
- **Database Connection Refused:** If `api` or `worker` fails to connect, check `docker compose ps` to ensure `sentinelops-postgres` has transitioned to `(healthy)`.
- **Reset Volume Data:** To perform a clean reset of database and redis volumes:
  ```bash
  docker compose down -v
  ```

