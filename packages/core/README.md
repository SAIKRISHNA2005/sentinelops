# @sentinelops/core

> **Package Scope:** Core domain utilities, invariant validators, and standard error builders  
> **Traceability:** Canonical Specification §4.3, Appendix Q.3, Phase 02  
> **Authors:** SentinelOps Core Team  

---

## Overview

`@sentinelops/core` provides fundamental domain invariants and shared utility helpers across the SentinelOps microservices and worker pipelines.

## Exported Utilities

- `assertUuidV4`: Enforces UUID v4 validation for primary and foreign keys.
- `assertIncidentNumber`: Validates the `INC-\d{4}` sequence pattern.
- `assertIso8601Utc`: Enforces strict UTC ISO-8601 timestamps with `Z` suffix.
- `createProblemDetails`: Generates RFC 7807 problem details payloads.
- `delay`: Asynchronous sleep utility for polling and backoff routines.

