# Changelog

All notable changes to the SentinelOps Autonomous Reliability Platform will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

---

## [Unreleased]

### Planned
- Public hosted deployment to Render and Vercel under free-tier Profile H boundaries.
- Live hosted smoke verification and cold-start telemetry calibration.

---

## [0.1.0] - 2026-10-31

### Added
- **CI/CD Pipelines & Container Release:**
  - Automated GitHub Actions CI workflow (`.github/workflows/ci.yml`) with least-privilege permissions, concurrency cancellation, and parallel test matrix.
  - Ephemeral PostgreSQL 16 service container for migration validation and RLS assertions.
  - Automated multi-stage Dockerfile build verification for backend API and worker with non-root execution (`USER node`).
  - Trivy vulnerability scanning and SPDX 2.3 Software Bill of Materials (SBOM) generation.
  - Automated weekly dependency vulnerability scans via `.github/dependabot.yml` for npm, Docker, and GitHub Actions.
  - Release tagging workflow (`.github/workflows/release.yml`) attaching SPDX SBOMs.
  - Disaster recovery database backup and restore scripts (`scripts/backup.sh`, `scripts/restore.sh`) with target host verification (`ALLOW_DB_TARGET=local|supabase`) and AES-256 encryption.
- **Security Hardening & Failure Lab:**
  - Automated backend security hardening suite validating RBAC matrix, HMAC SHA-256 webhook signatures, RLS tenant isolation, and sensitive credential redaction.
  - Full 29-scenario Failure Lab resilience suite (FL-01 to FL-29) verifying database/cache dropouts, LLM timeouts, and worker crash recovery.
  - Dormant read-only Model Context Protocol (MCP) server scaffolding (ADR-007) with stdio transport.
  - Automated Playwright user journeys A through J covering the full operational incident lifecycle.
  - Automated WCAG 2.1 AA accessibility audit verifying contrast ratios exceed 5.2:1 against surface base, HTML5 landmarks, modal focus trapping, and skip links.
  - Client session and storage isolation manager (`SessionManager`) preventing credential persistence.
- **Caching & Performance Engineering:**
  - Multi-driver non-authoritative caching architecture supporting `in-memory`, `local`, and `upstash` REST drivers.
  - Fail-open outage resilience guarantee (ADR-003: "Postgres is Truth, Redis is Cache") with zero HTTP 500 errors during Redis downtime.
  - Sliding-window rate limiter enforcing quotas per client tier and emitting standard `X-RateLimit-*` and `Retry-After` headers.
  - Upstash Redis command accounting tracking against the 500,000 monthly free-tier ceiling.
  - Client-side performance profiler and in-flight request deduplication card.
- **Reporting & Operational Dashboards:**
  - Post-incident report generation engine adhering to Spec Appendix K (14 required sections).
  - Dual-format export endpoints for structured JSON and clean GitHub-Flavored Markdown.
  - Narrative-only immutability guardrail preventing modification of authoritative timeline facts.
  - Executive reliability dashboard with severity breakdown, degraded services board, and custom SVG telemetry trend lines.
- **Remediation & Runbooks:**
  - Standard Operating Procedures (SOPs) engine with PostgreSQL GIN tsvector full-text search and immutable versioning.
  - Version-bound remediation proposal state machine (7 explicit states) with deterministic SHA-256 parameter hashing (`paramsHash`).
  - Simulated-only remediation executor (ADR-006) safely simulating infrastructure changes with zero cloud mutations.
  - Metric-grounded post-action verification algorithm taking $N=3$ samples over post-action window.
- **Durable Job Queue & Worker:**
  - PostgreSQL transactional job queue (`background_jobs` table with `FOR UPDATE SKIP LOCKED`).
  - Strict zero-BullMQ architecture (ADR-002) eliminating Redis idle polling costs.
  - Independent worker daemon with 300s lease renewal, exponential backoff retries, and graceful SIGTERM shutdown.
  - Real-time Server-Sent Events (SSE) progress streaming endpoint.
- **AI Investigation & Evidence Correlation:**
  - Bounded LangGraph state graph for autonomous root cause analysis with deterministic fallbacks.
  - Multi-provider AI router coordinating Gemini, Groq, Anthropic, and OpenRouter with circuit breaker cooldowns.
  - Sensitive credential redactor engine scrubbing JWTs, AWS keys, GitHub tokens, database URLs, and credit cards.
  - Untrusted input boundary tag encapsulation (`[USER_SUBMITTED_INPUT]`) rendering prompt injection attempts inert.
  - Multi-source correlation engine synthesizing alerts, traces, logs, and deployments.
  - Bounded exact-SHA GitHub source adapter extracting code windows ($\pm 20$ lines) with directory traversal protection.
- **Core Architecture & Foundation:**
  - Monorepo toolchain pinned to Node 24 LTS and pnpm 10.
  - Next.js 15+ App Router frontend console with dark mode design system.
  - Modular NestJS backend architecture with RFC 7807 problem details exception filters.
  - Supabase/PostgreSQL schema with 25+ domain tables, Row-Level Security default-deny, and Supabase JWKS authentication.
  - Docker Compose Profile L orchestration topology.

### Security
- Anti-self-approval rule enforced: AI agent identities can NEVER approve remediation proposals.
- Public Viewer role mutation lockout: Viewer persona is strictly prohibited from executing mutations, approving plans, or downloading raw evidence.
- Remediation execution mode locked to simulate across all environments (`REMEDIATION_EXECUTION_MODE=simulate`).
- Zero secrets verified across working tree.

