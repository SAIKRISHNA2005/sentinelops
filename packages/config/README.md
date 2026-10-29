# @sentinelops/config

> **Package Scope:** Environment schema validation and runtime configuration  
> **Traceability:** Canonical Specification §16.1, §16.2, Phase 02  
> **Authors:** SentinelOps Core Team  

---

## Overview

`@sentinelops/config` provides strict, fail-fast Zod environment validation for SentinelOps. It isolates server-side environment variables from browser-safe variables to prevent accidental credential leakage into client bundles.

## Features

- **Server Validation (`server.ts`):** Validates ports, log levels, execution profiles, and database URLs. Enforces that optional AI and cloud provider keys never block application startup.
- **Browser Validation (`browser.ts`):** Validates `NEXT_PUBLIC_*` variables. Actively blocks server-side credentials from client context.
- **Secret Redaction (`maskSecrets`):** Utility to sanitize configurations prior to console logging.

