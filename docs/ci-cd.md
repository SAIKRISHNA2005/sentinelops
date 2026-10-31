# SentinelOps CI/CD Pipeline & Release Engineering

> **Author:** Sai Krishnaa (Backend & Platform Lead)  
> **Traceability:** Spec §19, §18.2, Appendix H, Appendix Q.1  
> **Status:** Authoritative  

---

## 1. System Topology & Pipeline Flow

The SentinelOps CI/CD pipeline runs on GitHub Actions using least-privilege permissions (`contents: read` default).

```mermaid
flowchart TD
    PushPR["PR or Push to main"] --> GovJob["Job 1: Governance & Lint\n(Format, Gitignore, Docs, Types)"]
    GovJob --> TestMatrix["Job 2: Backend Test Suite\n(Node 24 LTS + Postgres 16 Service)"]
    GovJob --> Migrations["Job 3: Database Migrations\n(Postgres 16 + RLS Verification)"]
    GovJob --> DockerBuild["Job 4: Backend Docker Builds\n(API & Worker, Non-Root Check)"]
    GovJob --> SecurityScan["Job 5: Security Audits & SBOM\n(Trivy Scanner + SPDX SBOM)"]
    GovJob --> WebE2E["Job 6: Frontend Web Build\n(Next.js Build & Playwright E2E)"]
```

---

## 2. CI Jobs & Verification Proofs

| Job ID | Job Display Name | Target Environment | What It Proves | Required Check on Main? |
|---|---|---|---|---|
| `governance-and-lint` | Governance & Repository Hygiene | Node 24 LTS | Validates GFM formatting, `.gitignore` rules, doc standards, and TypeScript type safety. | **YES** |
| `backend-test-suite` | Backend Test Suite & Domain Verification | Node 24 + Postgres Container | Runs all 16 monorepo test suites (484 tests) and the 29-scenario Failure Lab. | **YES** |
| `database-migrations-and-rls` | Database Migrations & RLS Safety | Postgres 16 Alpine Service | Validates all 9 SQL migrations run sequentially without errors and RLS triggers fire. | **YES** |
| `backend-docker-build` | Backend Docker Builds & Image Hardening | Docker Buildx | Builds `services/api` and `services/worker`, ensuring non-root execution (`USER node`). | **YES** |
| `security-audit-and-sbom` | Security Audits & SBOM Generation | Trivy Container / SBOM | Scans dependencies for HIGH/CRITICAL CVEs and produces SPDX SBOM. | **YES** |
| `web-build-and-e2e` | Frontend Web Build & Playwright E2E | Node 24 LTS | Compiles Next.js 15+ App Router and executes Playwright Journeys A–J. | **YES** |

---

## 3. Required GitHub Checks Mapping for Branch Protection

When configuring branch protection for `main` in GitHub (**Settings** $\to$ **Branches**), mark the following exact job names as **Required Status Checks**:

1. `Governance & Repository Hygiene`
2. `Backend Test Suite & Domain Verification`
3. `Database Migrations & RLS Safety`
4. `Backend Docker Builds & Image Hardening`
5. `Security Audits & SBOM Generation`
6. `Frontend Web Build & Playwright E2E`

---

## 4. Environment Variables & Secret Exposure Matrix

| Variable / Secret | Where Configured | Secret Level | Exposure Scope |
|---|---|---|---|
| `NODE_ENV` | Job Definition | Public | Set to `test` in CI runner |
| `DEMO_EXECUTION_PROFILE` | Job Definition | Public | Set to `hosted_fixture` in CI |
| `DATABASE_URL` | Service Container | Public (Container) | Internal localhost connection string (`sentinelops_test`) |
| `REMEDIATION_EXECUTION_MODE` | Job Definition | Public | Locked to `simulate` |
| `GEMINI_API_KEY` | Environment `provider-smoke` | Protected Secret | Used only in manual dispatch `provider-smoke.yml` |

