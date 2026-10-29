# SentinelOps — Developer Quickstart & Environment Setup

> **Traceability:** Spec §18, Phase 02  
> **Status:** Authoritative  

---

## 1. Prerequisites

- **Node.js:** v24.x LTS (pinned in `.nvmrc`)
- **pnpm:** v10.x (pinned in root `package.json` `packageManager`)
- **Docker Desktop / WSL2:** Required for Profile L multi-service Compose execution (allocating ≥ 4 GB RAM)

## 2. Initial Setup

```powershell
# Run the automated setup script
powershell scripts/setup.ps1

# Or run manual pnpm install
pnpm install
```

## 3. Monorepo Scripts

| Command | Action |
| :--- | :--- |
| `pnpm test` | Executes native Node.js test suites across all packages |
| `pnpm lint` | Runs governance and zero-secrets verification |
| `pnpm verify` | Executes end-to-end verification via `scripts/verify-phase.ps1` |
| `docker compose up -d` | Launches Profile L local environment |

## 4. Workspaces Structure

- `apps/web`: Next.js 15+ frontend application
- `services/api`: NestJS backend API
- `services/worker`: PostgreSQL durable background worker
- `services/demo/*`: Synthetic target microservices (checkout, inventory, notifications)
- `packages/contracts`: Shared TypeScript contracts and Appendix Q.3 fixtures
- `packages/config`: Zod environment validation schemas
- `packages/core`: Core domain assertions and utilities
- `packages/telemetry`: Structured logger and correlation ID helpers
- `packages/testing`: Mock factories and test helpers
- `database`: PostgreSQL migration tooling and pool

