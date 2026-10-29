# @sentinelops/telemetry

> **Package Scope:** Structured logging factory with zero-secrets automated redaction and correlation ID tracking  
> **Traceability:** Canonical Specification §14, §15, Appendix O.4, Phase 02  
> **Authors:** SentinelOps Core Team  

---

## Overview

`@sentinelops/telemetry` provides a lightweight, OTel/Pino-compatible structured JSON logger. It automatically scrubs authorization headers, passwords, secrets, and private keys from log streams before writing to stdout.

## Features

- **Automated Secret Scrubbing:** Sanitizes sensitive nested properties (`authorization`, `cookie`, `password`, `token`, `secret`, `key`).
- **Distributed Correlation Tracing:** Injects `x-correlation-id` / `x-request-id` into all structured log lines.
- **Log Aggregator Friendly:** Emits single-line JSON formatted for Grafana Loki and AWS CloudWatch ingestion.

