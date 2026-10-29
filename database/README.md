# @sentinelops/database

> **Package Scope:** PostgreSQL migrations, DDL schemas, RLS policies, seeds, and database connection pooling  
> **Lead Owner:** Sai Krishnaa (Backend & Platform Lead)  
> **Traceability:** Spec §8, §24, Appendix N.5, ADR-001  

---

## 1. Overview

The `@sentinelops/database` package provides the authoritative persistence tooling for SentinelOps. It implements PostgreSQL migrations, Row-Level Security (RLS) policies, idempotent seeds, connection pooling, and durable background job queues.

---

## 2. Invariants & Architecture Rules

- **Postgres is Truth:** PostgreSQL is the single authoritative store for incidents, jobs, runbooks, and audit trails. Redis is strictly an ephemeral cache and rate-limiting store.
- **Optimistic Concurrency:** State transitions increment the integer `version` property; stale concurrent writes return HTTP 409 Conflict.
- **Sequential Incident Numbers:** Generated via the `incident_number_seq` PostgreSQL sequence and formatted as `INC-%04d`.
- **Soft Deletes:** Records are flagged with `archived_at`; destructive hard deletes on core business entities are prohibited.
- **Append-Only Immutability:** The `audit_events` table enforces an un-bypassable database trigger (`trg_audit_events_immutable`) raising an exception on `UPDATE` or `DELETE`.

---

## 3. Migration Layout & Execution Tiers

Migrations are located in `database/migrations/` and executed in alphanumeric order:

1. `001_initial_schema.sql`: Core sequences, `services`, initial `incidents`, `background_jobs`, and base indexes.
2. `002_core_domain_tables.sql`: Full domain model: `profiles`, `organizations`, `alerts`, `deployments`, `investigations`, `evidence_items`, `hypotheses`, `runbooks`, `runbook_versions` (with GIN tsvector full-text search), `remediation_proposals`, `approvals`, `action_executions`, `verification_results`, `audit_events`, `agent_identities`, and `agent_runs`.
3. `003_rls_policies.sql`: Enables Row-Level Security with default-deny on all tables, creating explicit read policies for `authenticated` users and granting administrative rights to `service_role`. Revokes public access from `anon`.
4. `004_supabase_auth_integration.sql`: Supabase Auth trigger function (`handle_new_user`) mapping newly registered `auth.users` into `public.profiles` with the default role `viewer`.

### Portable vs. Supabase Execution:
- **Portable Local Execution:** Migrations 001-003 run seamlessly on disposable local PostgreSQL (Docker Compose Profile L) using native SQL and fallback `auth.uid()` stubs.
- **Supabase Cloud Execution:** All migrations including 004 run against the managed Supabase instance, wiring directly to `auth.users`.

---

## 4. Database Seeding & Safety Guards

Idempotent seed fixtures reside in `database/seeds/001_initial_seeds.sql` and `database/seeds/seed.ts`.

### Target Host Allowlist Safety Guard:
To prevent accidental seeding or migration runs against live production or wrong environments, the migration and seed runners verify the database host against a safety allowlist:
- `localhost`, `127.0.0.1`, `postgres`, and `test` are permitted by default.
- Remote hosts require explicit authorization via the `ALLOW_DB_TARGET` environment variable (e.g. `ALLOW_DB_TARGET=aws-0-us-east-1.pooler.supabase.com`).

---

## 5. Durable Queue Disaster Recovery & Restore Drill

SentinelOps utilizes PostgreSQL for durable background jobs (`background_jobs` table) with `FOR UPDATE SKIP LOCKED`.

### Disaster Recovery & Restore Procedure:
1. **Automated Export / Backup:**
   ```bash
   pg_dump -h $DB_HOST -U postgres -d sentinelops -F c -b -v -f ./backups/sentinelops_$(date +%Y%m%d_%H%M%S).dump
   ```
2. **Schema & Table Recovery:**
   ```bash
   pg_restore -h $RESTORE_HOST -U postgres -d sentinelops --clean --if-exists -v ./backups/sentinelops_backup.dump
   ```
3. **Queue Lease Recovery Drill (Post-Restore):**
   In the event of a worker crash or restore gap, claimed jobs with expired leases are recovered automatically by the worker process:
   ```sql
   UPDATE background_jobs
   SET status = 'queued',
       locked_by = NULL,
       locked_at = NULL,
       attempts = attempts + 1
   WHERE status = 'claimed'
     AND locked_at < NOW() - INTERVAL '5 minutes';
   ```
