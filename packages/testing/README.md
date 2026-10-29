# @sentinelops/testing

> **Package Scope:** Test harness utilities, fixture loaders, and mock factories  
> **Traceability:** Canonical Specification §25, Appendix Q, Phase 02  
> **Authors:** SentinelOps Core Team  

---

## Overview

`@sentinelops/testing` provides lightweight mocks and helpers for unit and integration tests across the SentinelOps microservices and shared libraries.

## Exported Utilities

- `createMockRequest`: Generates lightweight mock HTTP requests for middleware and controller testing.
- `createMockResponse`: Captures status codes and JSON bodies without spinning up real network listeners.
- `loadJsonFixture`: Safely loads Appendix Q.3 contract fixtures with path resolution.

