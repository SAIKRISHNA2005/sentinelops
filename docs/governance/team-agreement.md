# V5.0 Two-Member Team Execution Agreement & Governance

> **Status:** Binding Contract  
> **Milestone:** Foundation (Repository Setup & Governance)  
> **Last Verified:** 2026-10-28  
> **Traceability:** Spec §1–§5, Appendix O, v5.0 Team Contract  

---

## 1. Team Model & Teammate Ownership

SentinelOps is developed as a genuine two-member engineering collaboration:
- **Team Member 1 (TM1) — Sai Krishnaa (Backend & Platform Lead):**  
  Owns NestJS API, PostgreSQL schema, RLS policies, durable jobs (`background_jobs` with `SKIP LOCKED`), Redis cache/rate limiting, telemetry ingestion adapters, GitHub App webhook validation, LangGraph investigation graph, cloud deployment/infra, security testing, and platform governance.
- **Team Member 2 (TM2) — Shylesh Kumar (Frontend & Product Lead):**  
  Owns Next.js web application, UI/UX design system, client component hierarchy, accessibility (WCAG AA), state management, frontend testing (Playwright E2E), demo scenario workflows, public portfolio presentation, and video walk-through storyboards.

Both members contribute verified code, tests, documentation, and reciprocal code reviews throughout the platform milestones.

### 1.1 Mandatory Scope Non-Interference Rule
> [!CRITICAL]
> **Teammate 1 (Sai Krishnaa) shall NOT touch Teammate 2 (Shylesh Kumar)'s work, and Teammate 2 (Shylesh Kumar) shall NOT touch Teammate 1 (Sai Krishnaa)'s work.**
> - Sai Krishnaa strictly owns backend API, database, worker, cloud infrastructure, and security tooling. Shylesh Kumar must not modify these components.
> - Shylesh Kumar strictly owns frontend application, UI/UX components, design system, accessibility, user journeys, and Playwright E2E tests. Sai Krishnaa must not modify these components.
> - Shared files (`docs/team/governance-and-contracts-handoff.md`, `STATUS.md`, `proof/manifest.json`) are updated only in designated teammate sections or through reviewed PRs.

---

## 2. Locked Implementation Ownership Matrix

| Milestone | Sai Krishnaa (Backend / Platform Scope) | Shylesh Kumar (Frontend / Product Scope) | Shared Integration Gate |
|---|---|---|---|
| **Foundation** | Team agreement, repo governance, cloud eligibility, cost & secret policy | Product journey, demo storyboard, evidence inventory, acceptance checklist | Approve matrix, invite collaborator, verify $0 spend |
| **01** | Architecture, NestJS service boundaries, data/queue ADRs, backend acceptance IDs | Next.js UX architecture, component map, API contracts, frontend acceptance IDs | Jointly review ADRs and freeze interfaces before implementation |
| **02** | NestJS API, shared DTO validation, database tooling, API tests | Next.js app skeleton, design system, typed API client, frontend tests | Agree DTO/schema ownership and verify workspace builds |
| **03** | Postgres/Redis/API/worker Dockerfiles and local Compose services | Next.js Dockerfile, demo service fixtures, developer quickstart | Test Compose boot, collect separate resource reports |
| **04** | Supabase/Postgres migrations, RLS, auth verification, durable job schema | Auth UI, login/session flows, role-aware layouts, frontend auth tests | Verify role matrix and auth without exposing service credentials |
| **05** | Service/incident REST API, tenant isolation, lifecycle, audit events | Service registry and incident-list/detail UI, empty/loading/error states | Validate contract, RBAC, public Viewer demo capability |
| **06** | OTLP/ingestion adapters, alert endpoints, GitHub App webhook signature | Synthetic scenario generator, fixtures, timeline/telemetry presentation | Verify live local telemetry vs hosted fixture labeling |
| **07** | Evidence correlation, read-only GitHub exact-SHA lookup, source-unavailable types | Evidence explorer, code-location UI, source confidence and badges | Validate cited evidence IDs and negative auth tests |
| **08** | LangGraph.js bounded graph, deterministic fallback, typed investigation API | Investigation launch/results UI, progress/status views, explanation cards | Verify deterministic fixture output, timeout, and citations |
| **09** | Postgres job queue, worker leases/retries/recovery, event/status endpoints | Job progress UI, cancellation UX, hosted synchronous fixture path UI | Local crash/reclaim tests; H has no worker and no false async claims |
| **10** | Runbook schema, approval policy, simulate-only remediation, audit trail | Private approval/runbook UI and public read-only simulated outcomes | Role-negative tests and explicit simulated execution |
| **11** | Report-generation/export endpoints, pagination, secure evidence downloads | Full dashboard, incident drilldown, report UI, responsive tests | E2E report export and accurate fixture/live labels |
| **12** | Redis caching/rate limiting, failure fallback, Upstash command accounting | UI request throttling UX, retry/backoff handling, profiling | Redis outage, quota and baseline comparisons |
| **13** | Backend security tests: RBAC, webhook, RLS, queue, injection, rate limits | Frontend E2E, accessibility, session isolation, demo abuse tests | Cross-review findings and track remediation to closure |
| **14** | API/worker CI test jobs, migrations, backend Docker build, security scans | Web CI build/E2E, accessibility, release docs, artifact links | Protect main, review PRs, collect CI SHAs and proof |
| **15** | Owner-run Render API + Supabase/Upstash deployment, backend smoke tests | Owner-run Vercel deployment, hosted frontend E2E, Video A walkthrough | Verify actual H workflow, auth boundaries, cold start, deployment SHA |
| **16** | Optional EC2 Compose/worker/telemetry deployment plan and teardown runbook | Optional observability walkthrough and recorded demo UX proof | Owner approval required; NOT RUN optional is acceptable |
| **17** | Optional kind Kubernetes API/worker manifests, health/security checks | Optional web manifests, ingress, local end-to-end UX validation | Local-only proof; do not claim EKS |
| **18** | Optional Terraform modules for EC2/networking with validate/plan only | Optional Terraform docs, variables, cost checklist, proof capture | Owner alone controls apply/destroy; NOT RUN optional |
| **19** | Backend architecture, tests, worker recovery, Video B engineering walkthrough | Portfolio README, UX/demo story, Video A, screenshots, accessibility proof | Coauthor final evidence index, truthful status, credits, retrospective |

---

## 3. Collaboration & Code Review Protocol

1. **Independent Implementation Branches:**  
   - Format: `feature/<workstream-name>/sai` (for Sai Krishnaa) and `feature/<workstream-name>/shylesh` (for Shylesh Kumar).
   - Never branch directly from unmerged peer branches unless explicit contract integration requires it.
2. **Contract-First Dependency Order:**  
   - Sai Krishnaa defines and updates typed schemas (`packages/contracts`) and test fixtures first.
   - Shylesh Kumar reviews the contract PR and builds frontend components against typed fixtures.
3. **Reciprocal Code Review:**  
   - Sai Krishnaa must submit PRs to Shylesh Kumar for review.
   - Shylesh Kumar must submit PRs to Sai Krishnaa for review.
   - **Self-approvals and automated rubber-stamps are prohibited.**
   - Reviewers must check: functional correctness, contract compatibility, security boundaries, test execution evidence, and repository hygiene.
4. **Designated Integrator Policy:**  
   - Avoid simultaneous conflicting edits on shared files (`STATUS.md`, `proof/manifest.json`, lockfiles).
   - Sai Krishnaa serves as integrator for API/schema/database changes; Shylesh Kumar serves as integrator for UX/shared styling changes.
   - Follow-up integration PRs reconcile shared matrices after individual feature PRs merge.

---

## 4. Truthfulness & Non-Fabrication Pledge

- **Honest Evidence Only:** All reported test commands, outputs, SHAs, and proof links must reflect real executions.
- **Accurate Acceptance Status:** Every requirement must be classified truthfully:
  - `PASS — automated`: Check executed by automated test runner and passed.
  - `PASS — manual`: Check verified and documented by human owner.
  - `FAIL`: Check was executed and failed.
  - `BLOCKED`: Dependency or credential missing.
  - `NOT RUN`: Check has not been executed (acceptable for optional modules; never disguised as PASS).
- **Prohibition on Manufactured History:** No fake commit splitting, bot impersonation, or manufactured review comments.
