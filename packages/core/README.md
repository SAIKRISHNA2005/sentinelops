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


## Evidence Correlation Utilities (Appendix E.3, E.4, F.2, F.3)

- `normalizeErrorMessage`: Normalizes error strings by stripping dynamic parameters (`[UUID]`, `[TIMESTAMP]`, `[IP]`, `[PATH]`, `[STR]`, `[HEX]`, `[NUM]`).
- `generateErrorSignature` / `computeErrorSignature`: Produces deterministic 12-hex SHA-1 signatures for deduplicating error logs.
- `groupErrorsBySignature` / `groupLogsBySignature`: Groups logs by service and signature, tracking occurrence counts and time spans.
- `calculateCorrelationScore` / `calculateEvidenceScore`: Calculates explainable multi-signal correlation scores (weights sum strictly to 1.0).
- `correlateEvidenceItems`: Ranks evidence items descending by composite score and attaches deployment correlation notices.
- `buildBoundedPromQl` / `buildPromqlQuery`: Generates allowlisted, parameterized PromQL queries for metrics.
- `buildBoundedLogQl` / `buildLogqlQuery`: Generates escaped, length-capped LogQL queries for logs.
- `evaluateDeterministicDiagnostics`: Evaluates the 5 deterministic incident scenarios without non-deterministic AI.
