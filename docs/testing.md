# SentinelOps — Automated Testing & Verification Guide

> **Status:** Authoritative  
> **Authors:** Sai Krishnaa (Backend Lead) & Shylesh Kumar (Frontend Lead)  

---

## 1. Test Architecture

SentinelOps uses the high-performance native Node.js 24 test runner (`node:test`) for unit and integration testing, paired with Playwright for browser-level end-to-end verification.

```
tests/
├── foundation-alignment.test.mjs                # Monorepo structure, tooling & scripts
├── backend-architecture.test.mjs                # Domain boundaries & ADR compliance
├── frontend-architecture.test.mjs               # UI design tokens & accessibility invariants
├── database-and-auth-verification.test.mjs      # Migrations, RLS, Supabase auth & JWT
├── frontend-auth-verification.test.mjs          # Role switcher, auth provider & action gates
├── services-and-incidents-verification.test.mjs # Lifecycle state machine, API & idempotency
└── frontend-services-and-incidents-verification.test.mjs # Services catalog & incident UI
```

---

## 2. Test Execution Commands

### Run Full Test Suite
```powershell
node --test tests/*.test.mjs
```

### Run Monorepo Phase Verification
```powershell
powershell -ExecutionPolicy Bypass -File scripts/verify-phase.ps1
```
This script performs a 5-step gate:
1. Toolchain versions check (Node.js & pnpm).
2. Gitignore rule validation against sensitive files.
3. Documentation relative link and placeholder verification.
4. Full execution of all native Node test suites (173 tests).
5. Zero-secrets working tree scan across all source files.

### Next.js Production Build Verification
```powershell
pnpm --filter @sentinelops/web build
```
Validates TypeScript compilation, route resolution, and bundle generation without errors.

