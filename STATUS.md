# SentinelOps — Implementation Status & Architecture Invariants

> **Authoritative Tracking Document**  
> **Repository:** `sentinelops`  
> **Status:** ACTIVE DEVELOPMENT  
> **Branch Strategy:** `feature/<workstream-name>/sai` & `feature/<workstream-name>/shylesh`  
> **Universal Non-Interference:** Strict scope boundaries between Sai Krishnaa (Backend & Platform) and Shylesh Kumar (Frontend & Product)  

---

## 1. Executive Summary

SentinelOps is an autonomous AI-powered reliability engineering and incident remediation platform. This document serves as the single source of truth for completed deliverables, active workstreams, verified test evidence, and architectural invariant enforcement.

---

## 2. Milestone Deliverables & Verification Ledger

### Milestone 00: Project Planning & Canonical Governance
- **Sai Krishnaa (Backend & Platform):**
  - Repository foundation, monorepo architecture, governance documents (`AGENTS.md`, `SECURITY.md`, `CONTRIBUTING.md`).
  - Architecture specifications: `docs/architecture/backend-architecture.md`, Architectural Decision Records (ADRs 001-006).
  - Verification Suite: `tests/governance-verification.test.mjs` (16 tests passed).
- **Shylesh Kumar (Frontend & Product):**
  - Product requirements: `docs/product/product-journey.md`, `docs/product/demo-storyboard.md`, `docs/product/evidence-inventory.md`, `docs/product/acceptance-checklist.md`.
  - Design tokens, accessibility benchmarks (WCAG 2.1 AA), truthful synthetic fixture badge specifications.
  - Verification Suite: `tests/product-journey-verification.test.mjs` (14 tests passed).

### Milestone 01: Dev Foundation & Shared Contracts
- **Sai Krishnaa (Backend & Platform):**
  - Monorepo toolchain (Node 24 LTS pinned, pnpm workspace, TypeScript configuration).
  - Shared packages: `@sentinelops/config`, `@sentinelops/core`, `@sentinelops/telemetry`, `@sentinelops/testing`, `@sentinelops/contracts`.
  - Verification Suite: `tests/workspace-contracts.test.mjs` (16 tests passed).
- **Shylesh Kumar (Frontend & Product):**
  - Frontend contracts consumption, typed fixtures (`incident-bad-deployment.fixture.json`, `scenario-list.fixture.json`).
  - Verification Suite: `tests/product-journey-verification.test.mjs` (passed).

### Milestone 02: Modular API Skeleton & App Router Foundation
- **Sai Krishnaa (Backend & Platform):**
  - `services/api/`: NestJS modular API skeleton (`main.ts`, `app.module.ts`), domain modules (`incidents`, `jobs`, `services-catalog`, `audit`, `health`).
  - RFC 7807 problem details exception filter and optimistic concurrency version conflict checking (HTTP 409).
  - RBAC guard protecting mutations against public viewer role (HTTP 403).
  - `database/`: Initial PostgreSQL schema migration (`001_initial_schema.sql`) with `incident_number_seq` and connection pool manager.
  - Verification Suite: `tests/backend-api-verification.test.mjs` (13 tests passed).
- **Shylesh Kumar (Frontend & Product):**
  - `apps/web/`: Next.js 15+ App Router application skeleton, dark console design tokens in `globals.css` with verified WCAG 2.1 AA contrast ratios (> 4.5:1).
  - Typed API Client (`apps/web/lib/api-client.ts`) consuming `/api/v1` with role-based headers and RFC 7807 error parsing (`ProblemDetailsClientError`).
  - Optimistic concurrency 409 conflict detection with inline "Reload Latest" recovery prompt.
  - Interactive views: root console layout (`layout.tsx`), dashboard (`page.tsx`), incident grid (`incidents/page.tsx`), and detail triage view (`incidents/[id]/page.tsx`).
  - Core components: `SeverityBadge`, `StatusBadge`, `FixturePill` (`[SYNTHETIC SCENARIO]`), `ColdStartRadar` (50s threshold), `ActionGateButton` (Viewer role restriction).
  - Verification Suite: `tests/frontend-foundation-verification.test.mjs` (13 tests passed).

### Milestone 03: Local Compose Harness & Service Containers
- **Sai Krishnaa (Backend & Platform):**
  - Multi-stage Dockerfiles: `services/api/Dockerfile` (NestJS API, non-root `USER node`, `/health/liveness` probe) and `services/worker/Dockerfile` (PostgreSQL durable worker, non-root `USER node`).
  - Durable Worker Process (`services/worker/`): PostgreSQL transactional queue polling (`SKIP LOCKED`), zero BullMQ (ADR-002), SIGTERM/SIGINT graceful shutdown, and execution profile adaptation (`WORKER_ENABLED`).
  - Docker Compose Topology (`docker-compose.yml`): Profile L multi-service orchestration for `postgres:16-alpine`, `redis:7-alpine`, `api`, and `worker` with healthchecks, persistent volumes (`postgres_data`, `redis_data`), and isolated bridge network (`sentinelops-net`).
  - Verification Suite: `tests/container-infrastructure-verification.test.mjs` (14 tests passed).
- **Shylesh Kumar (Frontend & Product):**
  - `apps/web/Dockerfile`: Multi-stage Next.js standalone container with non-root `USER node` and port 3000 healthcheck.
  - Synthetic Demo Microservices (`services/demo/`): `checkout` (4001), `inventory` (4002), and `notifications` (4003) with health probes, failure simulation endpoints (INC-0001, INC-0002), and multi-stage Dockerfiles.
  - `docker-compose.yml`: Integrated `web` and synthetic demo microservices into Profile L topology attached to `sentinelops-net`.
  - Observability & Docs: Grafana dashboard template (`telemetry/dashboards/sentinelops-overview.json`) and container quickstart documentation (`docs/docker.md`).
  - Verification Suite: `tests/frontend-containers-verification.test.mjs` (14 tests passed).

### Milestone: Database Migrations, RLS, Auth Verification & Durable Job Schema
- **Status:** **COMPLETED & VERIFIED**
- **Sai Krishnaa (Backend & Platform Lead):**
  - Implementation Branch: `feature/database-auth/sai`
  - Database Migrations (`database/migrations/`):
    - `002_core_domain_tables.sql`: Defined complete domain model (25+ tables) including `profiles`, `organizations`, `alerts`, `deployments`, `investigations`, `evidence_items`, `hypotheses`, `runbooks`, `runbook_versions` (with GIN tsvector full-text search), `remediation_proposals`, `approvals`, `action_executions`, `verification_results`, `audit_events`, `agent_identities`, and `agent_runs`.
    - `003_rls_policies.sql`: Enabled Row-Level Security across all tables with default-deny policies, authenticated profile scoping (`id = auth.uid()`), and public grant revocation on sensitive tables (`audit_events`, `background_jobs`, `idempotency_records`).
    - `004_supabase_auth_integration.sql`: Automated user provisioning trigger function (`handle_new_user`) mapping newly registered `auth.users` into `public.profiles` with the default role `viewer`.
  - Append-Only Audit Immutability: Database trigger (`trg_audit_events_immutable`) on `audit_events` preventing any `UPDATE` or `DELETE` operations.
  - NestJS Server-Side Auth (`services/api/src/auth/`):
    - `AuthService`: Cryptographic JWT verification against Supabase JWKS (validating signature, expiry, audience, and issuer), resolving authoritative user role and permissions from `profiles` store while strictly ignoring client-controlled claims.
    - `AuthGuard` & `PermissionsGuard`: Deny-by-default RBAC evaluation enforcing Spec Appendix A permission matrix; unauthorized attempts automatically record `authz.denied` audit events.
    - Endpoints: `GET /api/v1/me` (identity, role, permissions) and admin-only `PATCH /api/v1/users/:id/role` (with self-role modification prevention and `user.role_changed` audit logging).
  - Database Seeds & Target Safety (`database/seeds/`):
    - Seed fixtures in `001_initial_seeds.sql` for Viewer, Responder, and Admin profiles, and demo services (`checkout`, `inventory`, `notifications`).
    - Seeding safety runner (`seed.ts`) verifying target host allowlist (`ALLOW_DB_TARGET`).
  - Shared Contracts (`packages/contracts/`):
    - Exported `UserProfile`, `UserIdentity`, `UpdateUserRoleDto`, `PermissionString`, and `ROLE_PERMISSIONS_MAP`.
    - Added test fixtures in `packages/contracts/src/fixtures/` (`user-profiles.fixture.json`, `jwks.fixture.json`).
  - Documentation:
    - `docs/data-model.md`: Complete Mermaid ER diagram, indexes, RLS matrix, and free-tier retention budget.
    - `docs/authentication.md`: Authentication flow sequence diagram, Appendix A matrix, and token troubleshooting.
    - `docs/security.md`: System trust boundaries, secret handling, and defense-in-depth architecture.
    - `docs/team/database-and-auth-handoff.md`: Handoff documentation for Shylesh Kumar.
  - Verification Suite: `tests/database-and-auth-verification.test.mjs` (24 tests passed).
- **Shylesh Kumar (Frontend & Product Lead):**
  - Implementation Branch: `feature/database-auth/shylesh`
  - Authentication State & Context (`apps/web/contexts/AuthContext.tsx`):
    - `AuthProvider` and `useAuth()` hook managing active user session, token attachment, role switching, and local storage synchronization (`sentinelops_auth_role`).
    - Pre-seeded fixture personas for Viewer (`viewer@sentinelops.test`), Responder (`responder@sentinelops.test`), and Admin (`admin@sentinelops.test`).
    - Client-side `can(permission)` evaluator implementing Spec Appendix A permission checks.
  - Console Authentication Page (`apps/web/app/login/page.tsx`):
    - Dedicated `/login` page with accessible form controls, ARIA landmarks, and status notifications.
    - One-click fast demo logins for all three roles with instant feedback.
    - Truthful fixture notice (`[SYNTHETIC AUTH CONSOLE]`) for Profile H demo mode.
  - Role-Aware Layout & Navigation (`apps/web/components/navigation/Navbar.tsx`):
    - Top navigation header with active user email, avatar chip, and interactive `RoleSwitcher` dropdown (`apps/web/components/auth/RoleSwitcher.tsx`).
    - Allows reviewers and visitors to test Viewer, Responder, and Admin perspectives instantly.
  - Action Gate Safeguards (`apps/web/components/remediation/ActionGateButton.tsx`):
    - Integrated with `useAuth` to dynamically enforce Viewer read-only restrictions with contract disclaimer tooltip.
  - Incident Detail Dynamic Integration (`apps/web/app/incidents/[id]/page.tsx`):
    - Incident triage and simulated remediation controls dynamically react to active session role.
  - Verification Suite: `tests/frontend-auth-verification.test.mjs` (12 tests passed).

### Milestone: Core Services Catalog & Incident Lifecycle State Machine
- **Status:** **COMPLETED & VERIFIED**
- **Sai Krishnaa (Backend & Platform Lead):**
  - Implementation Branch: `feature/incident-management/sai`
  - Database Migration (`database/migrations/`):
    - `005_incident_lifecycle_and_service_registry.sql`: Extended incident status constraints for legal state machine transitions (`open`, `acknowledged`, `investigating`, `identified`, `mitigating`, `resolved`). Added `assignee_id`, `assignee_name`, and `resolution_summary` to `incidents`. Added `dependencies`, `archived_at`, `environment`, and `version` to `services`. Created `incident_reopens` table with index and RLS.
  - Services Catalog REST API (`services/api/src/services-catalog/`):
    - `ServicesCatalogService` & `ServicesCatalogController`: Complete CRUD with slug validation, tier filtering (`tier-1`, `tier-2`, `tier-3`), optimistic locking (`version`), soft deletion via `archivedAt`, and audit event logging (`service.registered`, `service.updated`, `service.archived`).
  - Incident Lifecycle State Machine (`services/api/src/incidents/`):
    - `IncidentsService` & `IncidentsController`: Enforces Spec Appendix B.1 state machine transitions (`open` -> `acknowledged`/`investigating`/`resolved`, `acknowledged` -> `investigating`/`mitigating`/`resolved`, `investigating` -> `identified`/`mitigating`/`resolved`, `identified` -> `mitigating`/`resolved`, `mitigating` -> `resolved`, `resolved` -> `open`). Rejects illegal transition jumps with HTTP 400. Rejects arbitrary status modifications via PATCH. Requires non-empty `resolutionSummary` on resolution and `reason` on reopen.
    - Incident Assignment & Timeline Journal: Endpoints `POST /api/v1/incidents/:id/assign`, `POST /api/v1/incidents/:id/comments`, `GET /api/v1/incidents/:id/events`, `GET /api/v1/incidents/:id/reopens`.
  - Database-Backed Idempotency Interceptor (`services/api/src/common/interceptors/idempotency.interceptor.ts`):
    - Caches mutation responses using `Idempotency-Key` and request payload hash; detects conflicting payloads and throws HTTP 409 Conflict (`IDEMPOTENCY_CONFLICT`).
  - Shared Contracts (`packages/contracts/src/incidents.ts`):
    - Exported `IncidentStatus`, `LEGAL_INCIDENT_TRANSITIONS`, `ServiceSummary`, `ServiceDetail`, `CreateServiceDto`, `UpdateServiceDto`, `TransitionIncidentDto`, `AssignIncidentDto`, `CreateIncidentCommentDto`, `IncidentTimelineEvent`, `IncidentReopenRecord`.
  - Handoff & Coordination: `docs/team/services-and-incidents-handoff.md`.
  - Verification Suite: `tests/services-and-incidents-verification.test.mjs` (11 tests passed).
  - Monorepo Test Baseline: **158 tests passing across 56 test suites** with zero failures.
- **Shylesh Kumar (Frontend & Product Lead):**
  - Implementation Branch: `feature/incident-management/shylesh`
  - Status: **COMPLETED & VERIFIED**
  - Operations Console Status & Tier Badges (`apps/web/components/ui/Badge.tsx`):
    - Added high-contrast dark-mode status badges for `open` and `acknowledged` alongside existing `investigating`, `identified`, `mitigating`, and `resolved` badges.
    - Implemented `TierBadge` supporting `tier-1`, `tier-2`, and `tier-3` service criticality tiers.
  - Monitored Services Catalog (`apps/web/app/services/page.tsx`):
    - Created modern services directory with SLA uptime metrics overview, tier filter dropdown, real-time keyword search, loading skeletons, empty states, and resilient fallback fixtures for Profile H.
  - Global Navigation (`apps/web/components/navigation/Navbar.tsx`):
    - Added active `/services` route indicator in main navigation bar.
  - Incident Command Grid (`apps/web/app/incidents/page.tsx`):
    - Extended status filtering to include `open` and `acknowledged` lifecycle states.
    - Added Assignee column displaying user assignment badges and search filtering.
  - Incident Workspace & Detail View (`apps/web/app/incidents/[id]/page.tsx`):
    - Enforced Spec Appendix B.1 state machine transitions (`open` -> `acknowledged`/`investigating`/`resolved`, `acknowledged` -> `investigating`/`mitigating`/`resolved`, `investigating` -> `identified`/`mitigating`/`resolved`, `identified` -> `mitigating`/`resolved`, `mitigating` -> `resolved`, `resolved` -> `open`).
    - Added interactive Resolution modal requiring non-empty `resolutionSummary`.
    - Added Reopen modal requiring non-empty `reason`.
    - Added Assignment modal for responder reassignment.
    - Added Timeline activity journal with note/comment submission form.
    - Handled HTTP 409 Optimistic Concurrency conflict with reload banner and state preservation.
    - Role-based action gating disabling mutations for Viewer role with contract tooltip.
  - Strongly Typed API Client (`apps/web/lib/api-client.ts`):
    - Integrated service catalog queries, lifecycle transitions, incident assignments, timeline notes, and event feeds.
  - Verification Suite: `tests/frontend-services-and-incidents-verification.test.mjs` (15 tests passed).
  - Next.js Web Build: `pnpm --filter @sentinelops/web build` passed cleanly (exit code 0; all 6 static/dynamic routes generated).
  - Monorepo Test Baseline: **173 tests passing across 61 test suites** with zero failures.

### Milestone: Telemetry Ingestion, Alert Processing & GitHub App Webhooks
- **Status:** **COMPLETED & VERIFIED**
- **Sai Krishnaa (Backend & Platform Lead):**
  - Implementation Branch: `feature/telemetry-ingestion/sai`
  - Sensitive Data Redactor Engine (`packages/telemetry/src/redactor.ts`):
    - Recursive zero-dependency redactor masking JWTs, AWS access keys (`AKIA*`), GitHub tokens (`ghp_*`), Bearer tokens, emails, Luhn-valid credit card numbers, database connection strings, asymmetric private keys, and script injection tags per Spec Appendix F.1.
  - Telemetry Log Streaming API (`services/api/src/telemetry/`):
    - Endpoints `POST /api/v1/telemetry/logs`, `POST /api/v1/telemetry/alerts`, `POST /api/v1/telemetry/deployments`.
    - Protected via `X-Ingestion-Token` authentication and token-based rate limiting (60 req/min).
    - Batch size limits (`INGEST_MAX_BATCH_EVENTS` = 500) and payload byte limits (`INGEST_MAX_BODY_BYTES` = 1MB returning HTTP 413 Payload Too Large on overflow).
    - Severity and ISO-8601 UTC timestamp normalization with event hash deduplication.
  - Alert Ingestion & Dynamic Incident Routing:
    - Deduplication key windowing (5-minute window) preventing alert floods.
    - Automatic correlation: links alert to active incident on the service (appending timeline commentary), or dynamically creates a new incident with matching severity when no active incident exists.
  - Deployment Change Event Tracking:
    - Records version, commit SHA, and repository details; correlates change events to active incident timelines.
  - GitHub App Webhook Integration (`services/api/src/webhooks/`):
    - Cryptographic raw-body HMAC SHA-256 signature verification (`X-Hub-Signature-256`) against `GITHUB_WEBHOOK_SECRET` using timing-safe comparison (`crypto.timingSafeEqual`).
    - Delivery deduplication via `X-GitHub-Delivery` ID preventing duplicate event processing.
    - Handles `push`, `workflow_run` (alert generation on CI failure), `deployment_status`, and `ping` events.
  - Database Migration (`database/migrations/006_telemetry_and_webhooks.sql`):
    - Created `telemetry_logs` and `github_deliveries` tables with indexes and RLS.
  - Shared Contracts (`packages/contracts/src/telemetry.ts`):
    - Exported `TelemetryLogEntry`, `IngestLogsDto`, `IngestLogsResponse`, `TelemetryAlertDto`, `IngestAlertResponse`, `TelemetryDeploymentDto`, `IngestDeploymentResponse`, `GitHubWebhookResponse`.
  - Handoff & Coordination: `docs/team/telemetry-and-ingestion-handoff.md`.
  - Verification Suite: `tests/telemetry-and-ingestion-verification.test.mjs` (20 tests passed).
  - Monorepo Test Baseline: **193 tests passing across 67 test suites** with zero failures.
- **Shylesh Kumar (Frontend & Product Lead):**
  - Implementation Branch: `feature/telemetry-ingestion/shylesh`
  - Status: **COMPLETED & VERIFIED**
  - Canonical Scenario Contracts & Definitions (`packages/contracts/src/scenarios.ts`):
    - Exported `CANONICAL_DEMO_SCENARIOS` with the 5 canonical failure modes from Spec §14.2 (`bad-canary-deployment`, `connection-pool-saturation`, `database-deadlock`, `dependency-latency-spike`, `auth-cert-expiry`).
  - Synthetic Demo Scenario Trigger Modal (`apps/web/components/scenarios/ScenarioTriggerModal.tsx`):
    - Modal UI with scenario catalog cards, target services, duration estimates, failure mode descriptions, and prominent truthful `[SYNTHETIC SCENARIO]` badges.
    - Role-based gating disabling execution for Viewer role with explanatory banner; enabled for Operator/Responder/Admin.
  - Admin Demo Environment Reset Modal (`apps/web/components/scenarios/DemoResetModal.tsx`):
    - Destructive action guard with `[SYNTHETIC ENVIRONMENT]` badge requiring typed confirmation `RESET DEMO`.
    - Strict Admin role check (`isAdmin`).
  - Chronological Incident Timeline Cards (`apps/web/app/incidents/[id]/page.tsx`):
    - Added `TimelineEventCard` component with visual cards for `alert` (rose badge, severity pills, rule name, and truthful `[SYNTHETIC SIGNAL]` tag) and `deployment` (cyan badge, commit SHA monospace chip, version, author).
    - Pre-seeded fallback telemetry and deployment events in `FALLBACK_EVENTS` for Profile H resilience.
  - Navigation & Console Integration:
    - Navbar launcher buttons ("Scenarios", Admin "Reset") in `apps/web/components/navigation/Navbar.tsx`.
    - "Trigger Demo Incident" button in incidents list header (`apps/web/app/incidents/page.tsx`).
  - Strongly Typed API Client (`apps/web/lib/api-client.ts`):
    - Added `getScenarios()`, `triggerScenario()`, `resetDemoEnvironment()`, `ingestAlert()`, `ingestDeployment()`.
  - Next.js Production Build:
    - `pnpm --filter @sentinelops/web build` passed cleanly (exit code 0; 7 static/dynamic routes generated).
  - Verification Suite:
    - `tests/frontend-telemetry-and-scenarios-verification.test.mjs` (13 tests passed across 6 test suites).
  - Monorepo Test Baseline: **206 tests passing across 73 test suites** with zero failures.

### Milestone: Evidence Correlation, Read-Only Source Lookup & Diagnostics
- **Status:** **COMPLETED & VERIFIED (Full Milestone)**
- **Sai Krishnaa (Backend & Platform Lead):**
  - Implementation Branch: `feature/evidence-correlation/sai`
  - Explainable Multi-Signal Scoring Engine (`packages/core/src/evidence/scoring.ts`):
    - Implemented mathematically bounded scoring weights summing strictly to 1.0:
      $$\text{Score} = 0.40 \times \text{TimeProximity} + 0.25 \times \text{ServiceRelationship} + 0.20 \times \text{Severity} + 0.15 \times \text{SignatureNovelty}$$
    - Explicit guardrail: Deployments are marked as `correlation` only and annotated with:
      *`Correlation only: Temporal proximity does NOT prove causal responsibility.`*
  - Error Normalization & 12-Hex SHA-1 Signature Grouping (`packages/core/src/evidence/signature.ts`):
    - Strips dynamic variables (`[UUID]`, `[TIMESTAMP]`, `[IP]`, `[PATH]`, `[STR]`, `[HEX]`, `[NUM]`).
    - Produces deterministic 12-hex SHA-1 signatures to deduplicate high-frequency error logs by `service + signature`.
  - Allowlisted PromQL & Escaped LogQL Templates (`packages/core/src/evidence/promql-templates.ts`, `logql-templates.ts`):
    - Strictly bounded PromQL metrics builder rejecting arbitrary injection.
    - Fixed LogQL templates with character escaping, 100-character filter limits, 60-minute time caps, and 500-row limits.
  - Read-Only Exact-SHA GitHub Source Lookup (`services/api/src/evidence/github-source-lookup.service.ts`):
    - Path traversal protection, 40-character commit SHA enforcement, 100 KB safety cap, bounded line extraction (max 50 lines).
    - Returns typed `SourceUnavailable` with reason (`missing_mapping`, `mismatched_commit`, `missing_file`, `frame_out_of_bounds`, etc.).
  - Deterministic Diagnostics Engine (`packages/core/src/evidence/diagnostics.ts`):
    - Non-AI rule evaluation across the 5 canonical scenarios with recommended actions, suspected causes, and confidence ratings.
  - Evidence Correlation & REST API Endpoints (`services/api/src/evidence/`):
    - `POST /api/v1/incidents/:id/evidence-preview`: Generates `EvidencePackage` (Responder/Admin only; Viewer role blocked with 403 Forbidden).
    - `GET /api/v1/services/:id/metrics`: Queries allowlisted bounded metrics.
    - `GET /api/v1/services/:id/logs`: Queries bounded logs with normalized error signatures.
    - `GET /api/v1/evidence/source-lookup`: Bounded read-only exact-SHA code snippet resolution.
  - Shared Contracts (`packages/contracts/src/evidence.ts`, `packages/contracts/src/index.ts`):
    - Exported `EvidencePackage`, `EvidenceItem`, `ScoreComponents`, `DeterministicDiagnosticFinding`, `SourceSnippet`, `SourceUnavailable`, `BoundedMetricQuery`, `BoundedLogQuery`, `BoundedSourceQuery`.
  - Documentation & Handoff:
    - `docs/evidence-correlation.md`: Complete architecture and specification reference.
    - `docs/team/phase-07-handoff.md`: Handoff documentation and contract guide for Shylesh Kumar.
    - `docs/architecture/backend-architecture.md`: System topology flowchart and multi-signal evidence pipeline.
    - `docs/api.md`: Comprehensive documentation of Section 5 evidence endpoints.
  - Verification Suite: `tests/evidence-correlation-verification.test.mjs` (26 tests passed across 8 test suites).
- **Shylesh Kumar (Frontend & Product Lead):**
  - Implementation Branch: `feature/evidence-explorer/shylesh`
  - Multi-Signal Evidence Explorer Console (`apps/web/components/evidence/EvidenceExplorer.tsx`):
    - Interactive console rendering multi-signal telemetry correlation across metrics, logs, deployments, and GitHub source snippets.
    - Signal filtering tabs (All Signals, Metrics, Logs, Deployments, Source Locations) with item counts and time window bounds.
    - Mandatory deployment correlation disclaimer banner with high-visibility amber styling:
      *`Correlation only: Temporal proximity does NOT prove causal responsibility.`*
    - Interactive 4-part explainable score breakdown drawer dynamically breaking down weights (40% Time Proximity, 25% Topology Match, 20% Severity Level, 15% Signature Novelty).
    - Deterministic Rule-Based Diagnostic Finding Card displaying suspected trigger, recommended remediation action, confidence percentage, and data quality flags.
  - Bounded Exact-SHA Code Location Inspector (`apps/web/components/evidence/CodeLocationViewer.tsx`):
    - Monospace code inspection window bounded to 50 lines maximum around `targetLine` with memory safety boundary notice.
    - Line number gutter, active stack frame highlight indicator (`▶`), copyable commit SHA, and exact revision verification badge.
  - Source Confidence & Execution Profile Badges (`apps/web/components/evidence/ConfidenceBadge.tsx`, `ProfileBadge.tsx`):
    - Confidence badges supporting `exact_sha` (emerald), `high` (cyan), `approximate` (amber), and `low` (slate) with ARIA labels and score percentages.
    - Dynamic profile badge rendering `[PROFILE H: HOSTED FIXTURE]`, `[PROFILE L: DOCKER COMPOSE]`, or `[PROFILE E: EC2 LIVE PROOF]` from client environment tokens.
  - Typed Degraded State Transparency Card (`apps/web/components/evidence/SourceUnavailableCard.tsx`):
    - Renders typed degraded states (`provider_unavailable`, `provider_timeout`, `missing_file`, `frame_out_of_bounds`, etc.) with design boundary explanations without fabricated zeroes.
  - Strongly Typed ApiClient Extensions (`apps/web/lib/api-client.ts`):
    - Added `previewIncidentEvidence()`, `getServiceMetrics()`, `getServiceLogs()`, and `lookupSourceSnippet()`.
  - Incident Detail Page Integration (`apps/web/app/incidents/[id]/page.tsx`):
    - Mounted `EvidenceExplorer` with interactive source snippet inspection modal, evidence refresh trigger, and pre-seeded `FALLBACK_EVIDENCE_PACKAGE` for Profile H resilience.
  - Next.js Production Build:
    - `pnpm build` verified clean (exit code 0; 7 static/dynamic routes compiled).
  - Verification Suite:
    - `tests/frontend-evidence-explorer-verification.test.mjs` (11 tests passed across 6 test suites).
  - Monorepo Test Baseline: **243 tests passing across 87 test suites** with zero failures.
  - Monorepo Test Baseline: **232 tests passing across 81 test suites** with zero failures.
  - Workspace Build: `pnpm build` passed cleanly across all packages and Next.js (exit code 0; 7 static/dynamic routes generated).

### Milestone: AI Investigation Engine, Bounded Graph & Investigation API
- **Status:** **COMPLETED & VERIFIED (Full Milestone)**
- **Sai Krishnaa (Backend & Platform Lead):**
  - Implementation Branch: `feature/investigation-graph/sai`
  - Multi-Provider LLM Router with Circuit Breakers (`packages/agent-runtime/src/providers/`):
    - `LlmProvider` interface and typed error taxonomy (`RATE_LIMIT`, `AUTH`, `INVALID_REQUEST`, `OUTAGE`, `TIMEOUT`, `INVALID_OUTPUT`).
    - `LlmProviderRouter`: Priority-based router (OpenRouter `google/gemini-2.5-flash` or env model -> MockProvider -> Deterministic Rules Engine). Instant circuit breaker tripping on AUTH errors (0 retries), bounded retries ($n \le 2$) with exponential backoff on 429/timeouts, and graceful fallback to deterministic execution.
    - `MockProvider`: Scripted failure and test modes (`success`, `timeout`, `auth_error`, `rate_limit`, `outage`, `malformed_json`, `hallucinated_evidence_id`, `prompt_injection`) ensuring robust test isolation without live API dependencies.
    - `OpenRouterProvider`: Secure OpenRouter completion adapter reading `OPENROUTER_MODEL`, enforcing per-request timeouts, with zero secret/key leakage in logs.
  - Redaction Pipeline & Prompt Injection Defense (`packages/agent-runtime/src/redaction/`):
    - `AgentRedactor`: Enforces `LLM_EXTERNAL_DATA_ENABLED=false` by default, redacting credentials, tokens, passwords, and private keys.
    - Untrusted log signals wrapped in boundary markers (`<UNTRUSTED_SIGNAL>`), neutralizing prompt injections (`[INJECTION_NEUTRALIZED]`).
  - Allowlisted Tool Registry & Bounded Source Adapter (`packages/agent-runtime/src/tools/`):
    - Allowlisted tool execution across 9 incident investigation tools (`get_incident_context`, `query_service_logs`, `get_service_metrics`, `get_recent_deployments`, `get_dependency_health`, `search_runbooks`, `find_similar_incidents`, `create_hypothesis`, `propose_remediation`).
    - SQL/shell execution injection prevention; public `viewer` role blocked from mutating tools.
    - `BoundedGitHubSourceAdapter`: Validates 40-character commit SHAs, relative paths, rejects path traversal (`..`, absolute paths), and caps line windows at 50 lines with typed `SourceUnavailable` responses.
  - Agent Identity & Capability Model (`packages/agent-runtime/src/identity/`):
    - Default identity `sentinel-investigator` with capability scoping and revocation checks.
    - Strict Anti-Self-Approval Rule: AI agents are programmatically blocked from approving their own remediation proposals.
  - Declarative Agent Skills & Loader (`agent-skills/`, `packages/agent-runtime/src/skills/`):
    - Created 3 declarative skills with `SKILL.md`, `input.schema.json`, and `expected-evidence.json`: `investigate-bad-deployment`, `investigate-dependency-timeout`, and `propose-safe-demo-rollback`.
  - Bounded Investigation State Machine & Graph (`packages/agent-runtime/src/graph/`):
    - Enforces cycle bounds ($n \le 8$ tool calls, 120s timeout).
    - Citation Grounding Engine: Validates every cited evidence ID against stored incident evidence, strips hallucinated IDs, and computes grounding metrics.
    - Deterministic Fallback: Generates evidence-backed hypotheses and reports with zero external provider keys.
  - Evaluation Harness & Canonical Scenarios (`packages/agent-runtime/src/evals/`, `evals/cases/`):
    - Evaluated 5 canonical scenario cases measuring grounding rate, top-1 accuracy, unsupported claim rate, and latency.
    - Baseline evaluation recorded in `docs/evaluation-results.md`.
  - REST API Endpoints (`services/api/src/investigations/`, `services/api/src/settings/`):
    - `POST /api/v1/incidents/:id/investigations`: Launches or simulates automated investigation (Responder/Admin only; Viewer role blocked with 403 Forbidden).
    - `GET /api/v1/investigations/:id`: Retrieves full investigation report, cited evidence, and timeline events.
    - `GET /api/v1/settings/providers`: Sanitized provider health and circuit breaker status (Responder/Admin only; Viewer role blocked with 403 Forbidden).
  - Shared Contracts & Architecture Docs:
    - Exported `InvestigationReport`, `Hypothesis`, `ProviderConfigStatus`, `AgentIdentity`, `AgentCapability`, `LaunchInvestigationDto` in `@sentinelops/contracts`.
    - Documented system in `docs/ai-investigation.md`, `docs/evaluation-results.md`, and `docs/team/ai-investigation-handoff.md`.
  - Verification Suite: `tests/ai-investigation-verification.test.mjs` (23 tests passed across 10 test suites).
  - Monorepo Test Baseline: **266 tests passing across 97 test suites** with zero failures.
- **Shylesh Kumar (Frontend & Product Lead):**
  - Implementation Branch: `feature/investigation-ui/shylesh`
  - Autonomous Investigation Launcher (`apps/web/components/investigation/InvestigationLauncher.tsx`):
    - Action-gated launch bar and confirmation modal with execution bounds notices (max 8 tools, 120s timeout, PII masking).
    - Enforced public viewer read-only protection: disabled button with explanatory tooltip for `viewer` role.
  - Multi-Stage Investigation Progress Stepper (`apps/web/components/investigation/InvestigationProgressStepper.tsx`):
    - 4-step pipeline: Context Ingestion $\to$ Signal Correlation $\to$ Hypothesis Formulation $\to$ Grounding & Remediation.
    - Accessible ARIA live region (`role="region"`, `aria-live="polite"`), radar pulse for active steps, and degraded/unavailable alerts.
  - Hypothesis Explanation Cards (`apps/web/components/investigation/HypothesisCard.tsx`):
    - Rich collapsible cards rendering status badges (`VALIDATED HYPOTHESIS`, `CANDIDATE`, `REFUTED`).
    - Primary hypothesis callout (`★ PRIMARY ROOT CAUSE`) with glowing emerald border.
    - Confidence pill with subjective ranking score tooltip disclaimer (*"Subjective ranking score. NOT a calibrated statistical probability"*).
    - Grounded evidence citations (`📎`), refuting counter-evidence (`⚠️`), suspected triggers, and next verification checks.
  - Investigation Results Workspace (`apps/web/components/investigation/InvestigationResultsView.tsx`):
    - Full console view displaying executive summary, primary hypothesis, collapsible alternate hypotheses, and remediation actions.
    - Truthful labels: `[DETERMINISTIC FALLBACK: RULE-BASED]` and `[SYNTHETIC INVESTIGATION]`.
    - Inconclusive warning banner and hallucination stripper alert when ungrounded citations are stripped.
  - Provider Health & Governance View (`apps/web/components/investigation/ProviderStatusBanner.tsx`):
    - Sanitized provider health and circuit breaker status drawer (zero secrets/keys exposed).
  - Strongly Typed ApiClient Extensions (`apps/web/lib/api-client.ts`, `investigation-fixtures.ts`):
    - Added `launchInvestigation()`, `getInvestigation()`, `getProviderSettings()`.
    - Provided complete offline fallback fixtures for all canonical scenarios (Profile H resilience).
  - Incident Detail Page Integration (`apps/web/app/incidents/[id]/page.tsx`):
    - Mounted the AI Investigation Workspace seamlessly alongside the Affected Topology and Evidence Explorer.
  - Next.js Production Build:
    - `pnpm --filter @sentinelops/web build` passed cleanly (exit code 0; 7 static/dynamic routes compiled).
  - Verification Suite:
    - `tests/frontend-investigation-verification.test.mjs` (14 tests passed across 7 test suites).
  - Monorepo Test Baseline: **280 tests passing across 104 test suites** with zero failures.

### Milestone: Durable Background Jobs, Worker Leases, Retries & Job Status API
- **Status:** **COMPLETED & VERIFIED (Full Milestone)**
- **Sai Krishnaa (Backend & Platform Lead):**
  - Implementation Branch: `feature/durable-job-queue/sai`
  - PostgreSQL Durable Job Queue Engine (`services/api/src/jobs/jobs.service.ts`):
    - Atomic job claiming with transactional `SELECT ... FOR UPDATE SKIP LOCKED` logic (Zero BullMQ per ADR-002).
    - Priority-based scheduling (priority 1 executes before 5 and 10).
    - Idempotency key tracking on enqueuing preventing duplicate jobs.
  - Worker Leases & Stale Lease Recovery (`services/worker/src/worker.service.ts`):
    - Lease duration tracking with periodic heartbeats during execution.
    - Automated stale lease detection and reclamation on worker startup and on every poll loop without job loss or duplication.
  - Exponential Backoff Retries with Randomized Jitter:
    - Jittered exponential delay `min(60s, 2^attempt * 2s) + jitter` on transient task errors.
    - Bounded retries up to `maxAttempts` (default 3); transitions to terminal `failed` state with error message upon reaching limit.
  - Append-Only Event Journal (`database/migrations/007_durable_job_queue_enhancements.sql`):
    - Created `job_events` table with strictly monotonic sequence numbers (`1, 2, 3...`) per job.
    - Captures state transitions: `job.enqueued`, `job.claimed`, `job.heartbeat`, `job.progress`, `job.retried`, `job.failed`, `job.lease_recovered`, `job.cancelled`, `job.completed`.
  - Execution Profile Duality (Profile H vs Profile L):
    - Profile H (`hosted_fixture`, `WORKER_ENABLED=false`): Synchronously advances bounded fixture jobs; worker daemon truthfully disabled to obey free-tier limits without false async claims.
    - Profile L (`local_compose`, `WORKER_ENABLED=true`): Asynchronous polling worker container with graceful SIGTERM/SIGINT shutdown.
  - Typed REST & SSE Streaming Endpoints (`services/api/src/jobs/jobs.controller.ts`, `services/api/src/main.ts`):
    - `POST /api/v1/jobs`: Enqueue background job (Operator/Admin only, HTTP 403 for Viewer).
    - `GET /api/v1/jobs`: Filter jobs by `status`, `type`, `incidentId`, and `limit`.
    - `GET /api/v1/jobs/:id`: Retrieve single job status and metadata.
    - `POST /api/v1/jobs/:id/cancel`: Graceful cancellation (Operator/Admin only, HTTP 403 for Viewer).
    - `GET /api/v1/jobs/:id/events`: Chronological event journal.
    - `GET /api/v1/jobs/:id/stream`: Real-time SSE stream with 15s heartbeats, initial state hydration, and `X-Accel-Buffering: no`.
  - Updated Contracts (`packages/contracts/src/jobs.ts`):
    - Exported `JobRecord`, `JobType`, `JobStatus`, `JobEventRecord`, `JobEventType`, `EnqueueJobDto`, `CancelJobDto`, `HeartbeatJobDto`, `CompleteJobDto`, `FailJobDto`, `JobFilterQueryDto`.
  - Handoff Documentation:
    - Authored `docs/team/durable-job-queue-handoff.md` with typed contracts, API schemas, and frontend integration instructions for Shylesh Kumar.
  - Verification Suite:
    - `tests/durable-job-queue-verification.test.mjs` (18 tests passed across 10 test suites).
  - Monorepo Test Baseline: **298 tests passing across 114 test suites** with zero failures.
- **Shylesh Kumar (Frontend & Product Lead):**
  - Implementation Branch: `feature/durable-job-ui/shylesh`
  - Dynamic Job Progress Stepper (`apps/web/components/jobs/JobProgressStepper.tsx`):
    - 4-stage execution track: Enqueued -> Claimed -> Processing -> Finished.
    - Dynamic attempt counters (`attempts/maxAttempts`), priority badge, worker lock identifier, and accessible ARIA live region (`role="region"`, `aria-live="polite"`).
  - Truthful Job Status Badges (`apps/web/components/jobs/JobStatusBadge.tsx`):
    - Distinct visual styles for all 6 job states: `queued`, `claimed`, `running`, `completed`, `failed`, `cancelled`.
    - Profile H transparency: `Hosted Fixture` badge indicating synchronous execution without misleading background worker claims.
  - Append-Only Event Journal (`apps/web/components/jobs/JobEventsTimeline.tsx`):
    - Chronological event timeline with monotonic sequence numbers (`#1, #2...`), formatted UTC timestamps, and expandable payload inspection.
    - Live connection state indicators: `Connected (SSE)` (emerald pulse) or `Polling (3s Fallback)` (amber).
  - Role-Gated Job Cancellation Dialog (`apps/web/components/jobs/JobCancelModal.tsx`):
    - Accessible modal with focus trapping, Escape key listener, and required cancellation reason text input.
    - Public viewer security boundary: `viewer` role sees disabled confirmation with warning banner explaining read-only demo status.
  - Centralized Queue Dashboard & Console (`apps/web/app/jobs/page.tsx`, `JobConsole.tsx`):
    - Top KPI metric counters (Total, Queued, Active, Completed, Failed/Cancelled).
    - Status and type dropdown filter controls with instant client-side query updating.
    - Split-view layout: responsive job list on the left, live monitoring console on the right.
    - Seamless top navigation integration via `Navbar.tsx` (`Queue` link).
  - Offline Fixtures & ApiClient Extensions (`apps/web/lib/job-fixtures.ts`, `apps/web/lib/api-client.ts`):
    - Added strongly typed helper methods: `getJobs()`, `getJob()`, `getJobEvents()`, `cancelJob()`, `enqueueJob()`.
    - Pre-seeded fallback jobs covering all status states for resilient offline demonstration.
  - Next.js Production Build:
    - `pnpm --filter @sentinelops/web build` passed cleanly (exit code 0; 8 static and dynamic routes compiled).
  - Verification Suite:
    - `tests/frontend-durable-jobs-verification.test.mjs` (10 tests passed across 8 test suites).
  - Monorepo Test Baseline: **308 tests passing across 122 test suites** with zero failures.

### Milestone: Runbook Schema, Version-Bound Approvals, Simulated-Only Remediation & Verification
- **Sai Krishnaa (Backend & Platform Lead):**
  - Implementation Branch: `feature/runbook-remediation/sai`
  - Runbook Schema & Immutable Versioning (`services/api/src/runbooks/`):
    - Created `runbooks` and `runbook_versions` tables with full-text search vectors (`search_vector` generated column over title and summary with English dictionary).
    - Immutable versioning model: updates create version $v+1$; past reports cite runbook ID + version; soft-deletion via `archived_at`.
    - Seeded 6 canonical SOPs from Spec Appendix J (`SOP-001` through `SOP-006`).
  - Similar Incidents Retrieval Engine:
    - Implemented similarity ranking via normalized error signature matching + title full-text search with fallback disclaimer.
    - Pre-seeded 4 historical incidents with resolutions, including one where resolution did NOT work (`INC-2026-0810`).
  - Remediation Action Catalogue (`services/api/src/remediation/action-catalog.ts`):
    - Strict Zod schemas for all 5 canonical actions: `restart_demo_service`, `rollback_demo_deployment`, `disable_demo_feature_flag`, `clear_demo_test_queue`, `simulate_remediation`.
    - Dangerous or unallowlisted actions rejected with HTTP 422 Unprocessable Entity.
    - Canonical parameter sorting and deterministic SHA-256 hashing (`paramsHash`).
    - Preconditions evaluator with live vs simulated checks.
  - Proposal State Machine & Version-Bound Approvals (`services/api/src/remediation/remediation.service.ts`):
    - 7-state proposal lifecycle: `proposed` -> `pending_approval` -> `approved` -> `executing` -> `succeeded` / `failed` / `simulated`.
    - Editing a proposal increments `proposal_version`, invalidates prior approvals, and resets status to `pending_approval`.
    - Approvals bound to `proposal_version`, `paramsHash`, preconditions snapshot, and expiration TTL (computed via server/database time).
    - Anti-self-approval rule enforced: AI agent identities (`x-agent-identity: true` or `ai_agent`) can NEVER approve proposals.
    - Public viewer role blocked from approving or executing proposals with HTTP 403 Forbidden.
  - Executors & Server-Side Guardrail:
    - `SimulatedExecutor`: Class verified with zero network dependencies (ADR-006) producing synthetic telemetry effect metadata.
    - `DemoExecutor`: Profile L internal service caller.
    - Server-side startup lock on `REMEDIATION_EXECUTION_MODE=simulate`.
  - Deterministic Post-Action Verification Engine (`services/api/src/remediation/verification.service.ts`):
    - $N=3$ samples over post-action window.
    - Evaluates alert recovery and threshold ceilings (`IMPROVED` vs `NOT_IMPROVED` vs `UNKNOWN`).
    - Handler 200 OK is NOT considered proof; verification is strictly metric-grounded.
  - Shared Contracts (`packages/contracts/src/runbooks.ts`, `packages/contracts/src/remediation.ts`):
    - Fully typed DTOs and interfaces exported in `@sentinelops/contracts`.
    - Fixtures: `runbook-checkout-pool.fixture.json` and `remediation-proposal.fixture.json`.
  - Documentation:
    - Authored `docs/remediation.md`, `docs/runbooks-guide.md`, and `docs/team/runbook-remediation-handoff.md`.
  - Verification Suite:
    - `tests/remediation-and-runbooks-verification.test.mjs` (20 tests passed across 8 suites).
  - Monorepo Test Baseline: **328 tests passing across 130 test suites** with zero failures.
- **Shylesh Kumar (Frontend & Product Lead):**
  - Implementation Branch: `feature/runbook-remediation-ui/shylesh`
  - Remediation Review Panel (`apps/web/components/remediation/RemediationReviewPanel.tsx`):
    - Full proposal inspection: action type, target service, environment, risk pill (`low`, `medium`, `high`, `critical`), parameter hash, and evidence citations.
    - Live countdown timer tracking expiration TTL (`expiresAt`).
    - Preconditions safety checklist and automated rollback step sequence.
    - State-gated action controls across all 10 proposal statuses (`proposed`, `pending_approval`, `approved`, `executing`, `succeeded`, `simulated`, `failed`, `rejected`, `cancelled`, `expired`).
    - Two-step confirmation modal with required checkbox for simulation mode before execution.
    - Prominent `SIMULATION MODE — ZERO CLOUD MUTATION` banner and public Viewer boundary warning (Spec §24.2).
  - Deterministic Verification Results Card (`apps/web/components/remediation/VerificationResultsCard.tsx`):
    - Real-time outcome badge (`IMPROVED`, `NOT_IMPROVED`, `UNKNOWN`) and $N=3$ sample count pill.
    - Pre-action baseline vs post-action window metrics delta comparison table against threshold ceilings.
    - Grounded scientific guardrail confirming handler 200 OK is never proof of recovery.
  - Runbooks Management Console (`/runbooks`, `apps/web/components/runbooks/RunbooksConsole.tsx`):
    - Category filter tabs (`All SOPs`, `database`, `networking`, `deployment`, `incident_response`, `queue`, `performance`).
    - Instant full-text search input with clear query control and empty state ("No Relevant Runbook Found").
    - Responsive grid of Runbook cards with category badges, service identifiers, and error signatures.
  - Runbook Detail & Version Inspector Modal (`apps/web/components/runbooks/RunbookDetailModal.tsx`):
    - Renders 5 canonical SOP sections (Symptoms, Diagnostics, Mitigation, Rollback, Escalation).
    - Version history selector ($v1, v2\dots$) and side-by-side version diff mode.
    - Role-gated soft-archive button (`archived_at`).
  - Similar Incidents Panel (`apps/web/components/runbooks/SimilarIncidentsPanel.tsx`):
    - Historical incidents matching error signature / service / title.
    - Prior resolution display with truthful `resolutionWorked` badge (worked vs failed/ineffective).
    - Mandatory analytical disclaimer regarding similarity vs causation.
  - Page & Navigation Integration:
    - Dedicated `/runbooks` page (`apps/web/app/runbooks/page.tsx`).
    - Active `Runbooks` link added to top navigation (`apps/web/components/navigation/Navbar.tsx`).
    - Embedded `RemediationReviewPanel` and `SimilarIncidentsPanel` in incident triage workspace (`apps/web/app/incidents/[id]/page.tsx`).
  - Next.js Production Build:
    - `pnpm --filter @sentinelops/web build` passed cleanly (exit code 0; 9 static and dynamic routes compiled).
  - Verification Suite:
    - `tests/frontend-remediation-runbooks-verification.test.mjs` (15 tests passed across 8 suites).
  - Monorepo Test Baseline: **343 tests passing across 138 test suites** with zero failures.

### Milestone: Post-Incident Reports Generation, Export Endpoints & Evidence Download
- **Sai Krishnaa (Backend & Infrastructure Lead):**
  - Database Schema & Migration (`database/migrations/009_incident_reports_and_evidence_export.sql`):
    - Table `reports` with `incident_id`, immutable `version`, `status` (`draft | final | archived`), `generated_json`, and `narrative_markdown`.
    - Indexes on `incident_id`, `status`, `created_at`, and `(incident_id, version)`. RLS enabled.
  - Shared Contracts & Canonical Fixtures (`packages/contracts/src/reports.ts`, `packages/contracts/src/fixtures/report-canonical.fixture.json`):
    - Canonical `IncidentReportData` matching Spec Appendix K with 14 required sections.
    - `ReportRecord`, `UpdateReportNarrativeDto`, `PaginationMeta`, `PaginatedResponse<T>`, and `EvidenceDownloadPackage`.
  - Domain Services & Controllers (`services/api/src/reports/`):
    - `ReportBuilderService`: Deterministic factual synthesis, GFM Markdown renderer, and narrative immutability guard.
    - `ReportsService`: Report lifecycle management, in-memory/DB repository, optimistic concurrency control (HTTP 409), and path sanitization.
    - `ReportsController`: REST endpoints for JSON/Markdown exports, report generation, report listing, narrative editing, and evidence download.
  - Dual-Format Export Endpoints (`GET /api/v1/incidents/:id/report?format=json|md`):
    - Returns structured JSON adhering to Appendix K or clean GitHub-flavored Markdown with synthetic disclosure banner.
  - Narrative-Only Immutability Guardrail (`PUT /api/v1/reports/:id`):
    - Modifies commentary only (executive summary, impact, resolution, follow-ups, limitations). Authoritative facts (timeline, evidence, verification) are immutable.
  - Secure Evidence Download (`GET /api/v1/evidence/:id/download?format=json|raw`):
    - Role-gated (Responder/Admin only; Viewer returns HTTP 403 Forbidden) with strict directory traversal prevention (`..`, `/`, `\`, null bytes).
  - Standard Pagination Engine:
    - Supports offset/limit pagination with `PaginationMeta` (`page`, `limit`, `total`, `totalPages`, `hasNext`, `hasPrev`) across `/api/v1/reports` and `/api/v1/audit-logs`.
  - Durable Job Worker Integration:
    - Registered `report_generation` background job type on PostgreSQL durable queue.
  - Verification Suite:
    - `tests/reports-and-evidence-export-verification.test.mjs` (14 tests passed across 7 suites).
  - Monorepo Test Baseline: **357 tests passing across 145 test suites** with zero failures.

- **Shylesh Kumar (Frontend & Product Lead):**
  - Overview Dashboard Enhancements (`apps/web/app/page.tsx` & `apps/web/components/dashboard/`):
    - `SeverityBreakdownCard.tsx`: Visual breakdown by severity (`SEV-1 Critical`, `SEV-2 High`, `SEV-3 Medium`, `SEV-4 Low`) with direct links to filtered triage queues.
    - `DegradedServicesBoard.tsx`: Services status board with health badges, P99 latency, 5xx error rate, and active incident links.
    - `TelemetryTrendCard.tsx`: Custom SVG time-series visualizer supporting `1h`, `6h`, `24h`, and `7d` windows with error-rate and latency percentiles, recovery ceilings, and explicit "telemetry metrics unavailable" fallback states (never artificial zeros).
    - `RecentActivityFeed.tsx`: Correlated stream of Prometheus alerts, CI/CD events, active investigations counter, and simulated remediation verification badges.
    - Prominent `[SYNTHETIC DATA]` disclosure banner and interactive simulation launcher ("Trigger Demo Incident Simulation").
  - Incident Workspace Top-Level Tab Bar (`apps/web/app/incidents/[id]/page.tsx`):
    - Top-level operational tabs: `All Sections`, `Topology & AI`, `Evidence Explorer`, `Remediation & Guardrails`, `Runbooks & Similarity`, `Timeline Journal`, and `Post-Incident Report (Appendix K)`.
  - Post-Incident Report UI Components (`apps/web/components/reports/`):
    - `ReportViewerCard.tsx`: Rendered Appendix K report inspection view with Dual Export ("Export JSON" and "Export Markdown"), role-gated evidence package download, and role-gated narrative editor launcher.
    - `ReportEditorModal.tsx`: Live Markdown editor with preview, optimistic concurrency protection (`version`), and disclaimers affirming authoritative facts (timeline, diagnostics, actions, verification) are immutable.
    - Dedicated reports repository page: `apps/web/app/reports/page.tsx` with status filters and pagination controls.
    - Added `Reports` link to top navigation (`Navbar.tsx`).
  - Offline Fixtures & API Client (`apps/web/lib/`):
    - Added canonical fixtures in `report-fixtures.ts` (`FALLBACK_REPORT_FIXTURE`, `FALLBACK_REPORT_RECORD`, `FALLBACK_REPORTS_LIST`).
    - Implemented typed API methods in `api-client.ts`: `getIncidentReport`, `generateIncidentReport`, `listReports`, `getReportById`, `updateReportNarrative`, `downloadEvidence`.
  - Next.js Production Build:
    - `pnpm --filter @sentinelops/web build` passed cleanly (exit code 0; all 10 routes compiled).
  - Automated Verification:
    - `tests/frontend-dashboard-reports-verification.test.mjs` (11 tests passed across 5 suites).
  - Monorepo Test Baseline: **368 tests passing across 150 test suites** with zero failures.

### Milestone: Redis Caching, Distributed Rate Limiting & Upstash Quota Protection
- **Sai Krishnaa (Backend & Infrastructure Lead):**
  - Branch: `feature/redis-caching-rate-limiting/sai`
  - Multi-Driver Non-Authoritative Cache Architecture (`services/api/src/cache/`):
    - `CacheService`: Multi-driver orchestration supporting `in-memory`, `local`, `upstash` (REST), and `disabled` modes with automatic environment detection.
    - `ICacheDriver`: Standard driver interface for deterministic key storage, pattern invalidation, ping healthchecks, and sliding-window buckets.
    - `InMemoryCacheDriver`: Zero-dependency, memory-bounded driver with sliding-window timestamps tracking.
    - `UpstashRedisDriver`: Native `fetch`-based Upstash REST driver with 500ms `AbortController` timeout and command pipeline execution.
    - Outage Resilience Guarantee (ADR-003): "Postgres is Truth, Redis is Cache". Complete fail-open resilience on Redis downtime, timeout (>500ms), or network loss without throwing unhandled exceptions or causing HTTP 500 errors.
    - Deterministic Keyspace Generator: Enforces strict naming `sentinelops:<domain>:v1:<service>:<env>:<params>` with lexicographically sorted parameters.
    - Bounded TTL Enforcement: Clamps TTLs to 15s–180s (Spec Section 12) to prevent stale cache entries and memory bloat.
    - Cache-Aside Helper (`wrap()`): Guarantees identical data structure and values on cache hit vs miss.
  - Distributed Sliding-Window Rate Limiting (`RateLimiterService`):
    - Enforces sliding-window quotas per client IP/identity:
      - `public_demo_api`: 60 req/min
      - `webhook_ingestion`: 120 req/min
      - `operator_action`: 30 req/min
    - Fail-Open Resilience: Automatically allows traffic if cache layer times out or errors, preventing denial-of-service against legitimate users during cache degradation.
    - Telemetry Headers: Emits `X-RateLimit-Limit`, `X-RateLimit-Remaining`, and `X-RateLimit-Reset` on all public responses; emits `Retry-After` on HTTP 429.
  - Cross-Service Invalidation Hooks:
    - Service registration, update, or soft-deletion in `ServicesCatalogService` automatically invalidates `sentinelops:services:*`.
    - Runbook creation, update, or archive in `RunbooksService` automatically invalidates `sentinelops:runbooks:*`.
    - Remediation action execution in `RemediationService` automatically invalidates `sentinelops:remediation:*` and `sentinelops:services:*`.
  - Upstash Command Accounting & Quota Telemetry:
    - Tracks operations against the 500,000 monthly free-tier command ceiling (`UPSTASH_FREE_TIER_MONTHLY_COMMANDS`).
    - Reports real-time quota status: `normal` (<80%), `warning` (80–95%), and `exceeded` (>95%).
  - Diagnostics & Role-Governed Cache Endpoints:
    - `GET /api/v1/cache/stats`: Public diagnostic stats and command usage.
    - `GET /api/v1/cache/health`: Non-throwing connectivity and ping latency probe.
    - `POST /api/v1/cache/clear`: Domain/pattern invalidation; role-gated (Admin and Operator allowed; Viewer blocked with HTTP 403 Forbidden).
  - Shared Contracts & Canonical Fixtures:
    - Added `packages/contracts/src/cache.ts` and `packages/contracts/fixtures/cache-stats.fixture.json`.
  - Verification Suite:
    - `tests/redis-caching-and-rate-limiting-verification.test.mjs` (25 tests passed across 8 suites).
  - Monorepo Test Baseline: **393 tests passing across 158 test suites** with zero failures.

---

## 3. Decisions Made (Binding Architecture)

1. **Deployment Architecture (v4.0):** Three distinct profiles: H (hosted fixture portfolio, worker disabled), L (full local Compose with Postgres durable worker), E (optional time-boxed EC2 proof).
2. **Queue Architecture:** PostgreSQL transactional `background_jobs` with `SKIP LOCKED`. No BullMQ in v1.
3. **Data Invariants:** Spec Appendix Q.3 invariants strictly enforced (UTC ISO-8601 timestamps, UUID v4 IDs, `INC-\d{4}` sequential numbers, optimistic locking integer `version`, lowercase environment names, soft-delete `archived_at`).
4. **Remediation Guardrail:** `REMEDIATION_EXECUTION_MODE` is strictly locked to `simulate` across all environments.
5. **Public Viewer Boundary:** Public demo users are restricted to read-only Viewer access and pre-seeded synthetic fixtures. Public users cannot approve remediation or execute jobs.
6. **Zero Secrets in Repository:** Strict pre-commit and automated test scan enforcement preventing any real credentials or tokens from being committed.
7. **Mandatory Scope Non-Interference Rule:** Sai Krishnaa shall NOT touch Shylesh Kumar's work, and Shylesh Kumar shall NOT touch Sai Krishnaa's work. Scope boundaries and named branch suffixes (`/sai` and `/shylesh`) are strictly binding.
8. **Truthful Verification Status:** Foundation and Architecture milestones verify static contracts, ADR invariants, and token ratios. Live application compilation and browser testing are scheduled for runtime application milestones.
