# SentinelOps — Automated Testing & Verification Guide

> **Status:** Authoritative  
> **Authors:** Sai Krishnaa (Backend Lead) & Shylesh Kumar (Frontend Lead)  

---

## 1. Test Architecture

SentinelOps uses the high-performance native Node.js 24 test runner (`node:test`) for unit, integration, and security verification, paired with Playwright for browser-level end-to-end verification.

```
tests/
├── foundation-alignment.test.mjs                      # Monorepo structure, tooling & scripts
├── backend-architecture.test.mjs                      # Domain boundaries & ADR compliance
├── frontend-architecture.test.mjs                     # UI design tokens & accessibility invariants
├── database-and-auth-verification.test.mjs            # Migrations, RLS, Supabase auth & JWT
├── frontend-auth-verification.test.mjs                # Role switcher, auth provider & action gates
├── services-and-incidents-verification.test.mjs       # Lifecycle state machine, API & idempotency
├── frontend-services-and-incidents-verification.test.mjs # Services catalog & incident UI
├── container-infrastructure-verification.test.mjs     # Dockerfiles, Compose & worker topology
├── frontend-containers-verification.test.mjs           # Web container & synthetic demo services
├── telemetry-ingestion-verification.test.mjs          # OTel logs, metrics, alerts & GitHub webhooks
├── frontend-telemetry-verification.test.mjs           # Telemetry stream, metrics & alert UI
├── durable-queue-verification.test.mjs                # Postgres queue, lease recovery & workers
├── frontend-queue-verification.test.mjs               # Queue inspector & worker telemetry UI
├── ai-investigation-verification.test.mjs             # LangGraph, error taxonomy & Hallucination defense
├── frontend-investigation-verification.test.mjs       # Investigation graph & evidence explorer UI
├── remediation-and-runbooks-verification.test.mjs     # Runbook CRUD, FTS, simulation & verification
├── frontend-remediation-runbooks-verification.test.mjs # Remediation panel & runbooks UI
├── reports-and-evidence-export-verification.test.mjs  # Dual export (JSON/MD), pagination & downloads
├── frontend-dashboard-reports-verification.test.mjs   # Overview dashboard & report viewer UI
├── redis-caching-and-rate-limiting-verification.test.mjs # Multi-driver cache, rate limiter & Upstash
├── frontend-throttling-and-rate-limiting-verification.test.mjs # Throttling banner & quota card UI
├── backend-security-and-hardening-verification.test.mjs # RBAC, HMAC, RLS, injection & redactor
├── failure-lab-verification.test.mjs                  # Appendix P.5 29-scenario failure lab
└── mcp-boundary-verification.test.mjs                 # Read-only MCP tools & mutation guardrails
```

---

## 2. Test Execution Commands

### Run Full Test Suite (All 462 Tests)
```powershell
node --test tests/*.test.mjs
```

### Run Dedicated Security & Hardening Tests
```powershell
node --test tests/backend-security-and-hardening-verification.test.mjs
```

### Run Failure Lab Verification (Appendix P.5)
```powershell
node --test tests/failure-lab-verification.test.mjs
```

### Run Failure Lab Traceability Checker
```powershell
node scripts/check-failure-lab.mjs
```

### Run Model Context Protocol (MCP) Boundary Tests
```powershell
node --test tests/mcp-boundary-verification.test.mjs
```

### Run Monorepo Phase Verification
```powershell
powershell -ExecutionPolicy Bypass -File scripts/verify-phase.ps1
```
This script performs a 5-step gate:
1. Toolchain versions check (Node.js & pnpm).
2. Gitignore rule validation against sensitive files.
3. Documentation relative link and placeholder verification.
4. Full execution of all native Node test suites (462 tests across 175 suites).
5. Zero-secrets working tree scan across all source files.

### Next.js Production Build Verification
```powershell
pnpm --filter @sentinelops/web build
```
Validates TypeScript compilation, route resolution, and bundle generation without errors across all 10 operations console routes.
