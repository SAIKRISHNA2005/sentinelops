# @sentinelops/contracts

> **Package Scope:** Canonical TypeScript data contracts, DTO schemas, and Appendix Q.3 test fixtures  
> **Traceability:** Canonical Specification §8, §9, Appendix D, Appendix Q.3  
> **Authors:** SentinelOps Core Team  

---

## Overview

`@sentinelops/contracts` is the authoritative contract boundary between the NestJS backend API, PostgreSQL background worker, and Next.js operations console.

## Exported Modules

- `incidents.ts`: Incident entity types, status/severity enums, lifecycle transitions.
- `jobs.ts`: Background job DTOs, retry semantics, and investigation state models.
- `telemetry.ts`: Anomaly signal schemas, metric queries, and OTel span contracts.
- `audit.ts`: Remediation audit event logs, approver records, and execution outputs.
- `api-error.ts`: RFC 7807 Problem Details error models and HTTP status envelopes.
- `health.ts`: Liveness and readiness response shapes.
- `scenarios.ts`: Demo scenario triggers and preset parameters.
- `fixtures/`: Immutable Appendix Q.3 synthetic fixtures (`isFixture: true`).

