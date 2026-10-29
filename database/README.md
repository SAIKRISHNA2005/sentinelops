# @sentinelops/database

> **Package Scope:** PostgreSQL migrations, DDL schemas, RLS policies, and database connection pooling  
> **Lead Owner:** Sai Krishnaa (Backend & Platform Lead)  
> **Traceability:** Spec §8, §24, ADR-001  

---

## Overview

The `@sentinelops/database` package provides the authoritative persistence tooling for SentinelOps.

## Invariants & Rules

- **Postgres is Truth:** PostgreSQL is the single authoritative store for incidents, jobs, runbooks, and audit trails.
- **Optimistic Concurrency:** State transitions increment the integer `version` property; stale concurrent writes return HTTP 409.
- **Soft Deletes:** Records are flagged with `archived_at`; destructive hard deletes are prohibited.

## Migrations

- `database/migrations/001_initial_schema.sql`: Initial schema, `incident_number_seq`, tables, and indexes.

