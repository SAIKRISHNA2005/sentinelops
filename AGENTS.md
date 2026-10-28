# SentinelOps — Agent & Engineering Guidelines (`AGENTS.md`)

> **Repository Contract:** For Claude, Antigravity, and all human contributors  
> **Status:** Authoritative  
> **Traceability:** Spec §4.3, §28.3, Appendix O.7  
> **Last Updated:** 2026-10-28  

---

## 1. Repository Layout & Ownership Map

```
sentinelops/
├── apps/
│   └── web/              # Next.js 15+ frontend application (TM2 owned)
├── services/
│   ├── api/              # NestJS backend API (TM1 owned)
│   ├── worker/           # PostgreSQL durable job worker process (TM1 owned)
│   └── demo/             # Synthetic target microservices (checkout, inventory)
├── packages/
│   ├── contracts/        # Shared TypeScript contracts & DTOs (@sentinelops/contracts)
│   ├── config/           # Non-secret environment schema and configuration
│   └── core/             # Shared domain utilities
├── database/
│   ├── migrations/       # PostgreSQL migrations, triggers, RLS, full-text search
│   └── seeds/            # Initial scenario seeds & reference data
├── telemetry/
│   ├── otel-collector/   # OpenTelemetry collector configuration
│   ├── loki/             # Loki configuration (local/Compose Profile L)
│   └── prometheus/       # Prometheus scrape configurations
├── docs/                 # Architecture, governance, threat models, runbooks
├── proof/                # Sanitized engineering proof manifests and test logs
└── tests/                # Workspace-level integration and verification suites
```

### Team Ownership Matrix
- **Team Member 1 (TM1) — Sai Krishnaa:** NestJS backend, PostgreSQL schema, RLS, background jobs, Redis caching, telemetry adapters, GitHub App webhook signing, LangGraph agent, cloud infrastructure governance, security tests.
- **Team Member 2 (TM2) — Shylesh Kumar:** Next.js frontend, UI/UX design system, component hierarchy, accessibility (WCAG AA), client state management, Playwright E2E tests, demo walkthrough workflows.

---

## 2. Binding Architecture & Non-Negotiable Rules

1. **"Postgres is Truth, Redis is Cache":**  
   PostgreSQL is the authoritative store for incidents, jobs, runbooks, and audit logs. Redis (Upstash in H, Redis container in L) is used strictly for rate-limiting, ephemeral caching, and non-authoritative coordination. A Redis outage must never cause job loss or database corruption.
2. **"Never Trust Client Input":**  
   Never trust client-supplied `role`, `userId`, `approved`, or client timestamps for security-sensitive decisions. All role authorization and state transitions must be verified server-side.
3. **"No Arbitrary SQL / Shell / PromQL / LogQL from AI":**  
   The LangGraph investigation engine must execute only bounded, parameterized queries with strict timeouts and resource limits. Unrestricted prompt-to-SQL or shell execution is strictly prohibited.
4. **Zero Secrets in Repository:**  
   Never commit `.env` files, API keys, private keys, database passwords, or credentials. Client components must never receive server secrets (no server keys prefixed with `NEXT_PUBLIC_`).
5. **Simulated-Only Remediation:**  
   `REMEDIATION_EXECUTION_MODE` is locked to `simulate`. Automated actions against live infrastructure are disabled by contract.
6. **Public Viewer Boundary:**  
   Public demo users are restricted to read-only Viewer access and pre-seeded synthetic fixtures. Public users cannot approve remediation or execute jobs.
7. **PostgreSQL Durable Queue (No BullMQ):**  
   Durable background jobs use PostgreSQL transactional `background_jobs` table with `FOR UPDATE SKIP LOCKED`. Do not introduce BullMQ.

---

## 3. Execution Profiles (H / L / E)

- **Profile H (Hosted Public Portfolio — Vercel + Render + Supabase + Upstash):**  
  `WORKER_ENABLED=false`, `DEMO_EXECUTION_PROFILE=hosted_fixture`, `EVIDENCE_SOURCE_MODE=fixture`. Lightweight, bounded, synchronous request-driven demo. No always-on background worker.
- **Profile L (Complete Local Product — Docker Compose):**  
  Full NestJS API + separate PostgreSQL worker process, local Postgres, local Redis, OTel Collector, Loki, Prometheus, Tempo, Grafana, and synthetic services.
- **Profile E (Optional Time-Boxed EC2 Proof):**  
  Same Compose stack run on owner-provisioned AWS instance for time-boxed live verification, followed by immediate teardown.

---

## 4. Coding & Testing Standards

- **TypeScript Strict:** All code written in strict mode. No implicit `any`.
- **Zod at Boundaries:** Validate all incoming HTTP payloads, webhook raw bodies, and external responses with Zod schemas.
- **Domain Services Hold Logic:** Keep controllers and route handlers thin; encapsulate business logic, state transitions, and authorization checks in domain services.
- **Contract-First Changes:** When API contracts or schemas change, update `@sentinelops/contracts`, notify the other teammate in `docs/team/phase-NN-handoff.md`, and update corresponding tests.
- **Data-Consistency Invariants (Appendix Q.3):**  
  - Timestamps: ISO-8601 UTC with `Z` suffix.  
  - IDs: UUID v4 for primary keys.  
  - Incident Numbers: `INC-\d{4}` format generated by database sequence.  
  - Optimistic Locking: integer `version` property; reject stale writes with HTTP 409.  
  - Environment Names: lowercase (`production`, `staging`, `development`).  
  - Soft Deletes: `archived_at` timestamp; never hard-delete records.

---

## 5. Universal Git & Collaboration Safety Rule

> [!CRITICAL]
> **AI Coding Agents (including Antigravity) must NEVER execute Git or GitHub commands.**
> 
> All Git mutations (`add`, `commit`, `push`, `switch`, `merge`, `rebase`, `tag`, `pr`) are performed exclusively by the human engineer in their local terminal. The AI agent provides exact copy-paste PowerShell commands.
>
> **Branch Naming Standard:** Always use `feature/<workstream-name>/sai` (for Sai Krishnaa) or `feature/<workstream-name>/shylesh` (for Shylesh Kumar). Never include phase numbers in branch names.
>
> **Mandatory Scope Non-Interference Rule:** Teammate 1 (Sai Krishnaa) shall NOT touch Teammate 2 (Shylesh Kumar)'s work, and Teammate 2 (Shylesh Kumar) shall NOT touch Teammate 1 (Sai Krishnaa)'s work. Scope boundaries are strictly enforced.

---

## 6. The Standard Phase Loop

Every implementation task must follow this loop:
1. **Inspect:** Examine the existing repository state and package configurations.
2. **State:** Formulate a clear, surgical implementation plan.
3. **Implement:** Write minimal, well-crafted code respecting teammate boundaries.
4. **Test:** Execute real automated verification commands and record genuine output.
5. **Verify Security:** Audit `.gitignore`, ensure zero secrets, and check authorization negative paths.
6. **Update Records:** Update documentation, `STATUS.md`, and the phase handoff file.
7. **Report & Stop:** Deliver the standard completion report with manual Git commands, and STOP at the phase gate.

