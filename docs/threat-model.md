# SentinelOps Threat Model & Security Controls

> **Status:** Authoritative  
> **Traceability:** Spec §15, Appendix G, Appendix N.5  
> **Authors:** Sai Krishnaa (Backend & Platform Lead), Shylesh Kumar (Frontend & Product Lead)  
> **Last Updated:** 2026-10-31  

---

## 1. System Assets & Trust Boundaries

SentinelOps safeguards critical observability and remediation assets across three trust domains:

```mermaid
flowchart TD
    subgraph Untrusted_Edge["Untrusted Edge (Public Web / GitHub)"]
        PublicBrowser["Public Portfolio Viewer (Profile H)"]
        GitHubWebhook["GitHub App Webhook Event Stream"]
        UntrustedTelemetry["External Ingestion Payloads"]
    end

    subgraph Security_Perimeter["Security Perimeter (Authentication & Validation)"]
        SupabaseJWT["Supabase Auth JWT Validator"]
        HmacVerifier["GitHub HMAC SHA-256 Webhook Verifier"]
        RateLimiter["Sliding-Window Rate Limiter"]
        Redactor["Sensitive Data Redactor Pipeline"]
    end

    subgraph Core_Enclave["Trusted Execution Core (Private VPC / Local Network)"]
        NestApi["NestJS Core API (RBAC & State Machine)"]
        ToolRegistry["Bounded Allowlisted Tool Registry"]
        JobWorker["PostgreSQL Durable Queue Worker"]
    end

    subgraph Authoritative_Store["Authoritative Persistence Layer"]
        PostgresDB[("PostgreSQL Authoritative Database")]
        RedisCache[("Redis Ephemeral Cache & Throttle")]
    end

    PublicBrowser --> SupabaseJWT --> NestApi
    GitHubWebhook --> HmacVerifier --> NestApi
    UntrustedTelemetry --> RateLimiter --> Redactor --> NestApi
    NestApi --> ToolRegistry
    NestApi --> JobWorker
    NestApi --> PostgresDB
    NestApi -.-> RedisCache
    JobWorker --> PostgresDB
```

---

## 2. Threat Analysis & Implemented Controls

| Threat ID | Threat Category (STRIDE) | Attack Vector / Scenario | Implemented Mitigations & Controls | Verification Suite | Residual Risk / Operational Note |
|---|---|---|---|---|---|
| **THREAT-01** | Spoofing | Forged or expired JWT bearer tokens sent to API endpoints. | Standard `AuthGuard` verifies JWT signature, expiration, and audience claims via Supabase JWKS. Client-supplied user claims are ignored; identity is resolved strictly server-side. | `tests/backend-security-and-hardening-verification.test.mjs` (Suite 1) | If Supabase public JWKS endpoint is unavailable, token validation fails closed. |
| **THREAT-02** | Elevation of Privilege | Attacker sends `"role": "admin"` in JSON body or query param to escalate privileges. | `PermissionsGuard` and domain services resolve roles strictly from the PostgreSQL `profiles` table. Client-supplied role fields are discarded. | `tests/backend-security-and-hardening-verification.test.mjs` (Suite 1, 2) | Role changes require direct database mutation or owner credential. |
| **THREAT-03** | Tampering | Spoofed or replayed GitHub webhook payloads triggering unwanted deployments or alerts. | `GithubWebhookController` validates HMAC SHA-256 signature against `GITHUB_WEBHOOK_SECRET`. Delivery IDs are deduplicated idempotently via `webhook_deliveries` table. | `tests/backend-security-and-hardening-verification.test.mjs` (Suite 4) | Shared webhook secret rotation requires redeployment of API environment variable. |
| **THREAT-04** | Information Disclosure | Path traversal (`../../etc/passwd`) via source-fetching tools to extract files outside target repository. | `BoundedGitHubSourceAdapter` strictly rejects relative paths, path traversal tokens (`..`), and non-40-character SHAs before executing provider calls. | `tests/backend-security-and-hardening-verification.test.mjs` (Suite 5) | Source window is bounded to maximum ±20 lines around target stack trace line. |
| **THREAT-05** | Elevation of Privilege | Hostile prompt injection in error logs or runbooks attempting to command AI agent into tool execution (`"DROP TABLE"` or `"rm -rf"`). | `AgentRedactor` neutralizes adversarial commands and wraps untrusted signals in security boundary tags (`<untrusted_content>`). Tool registry strictly validates allowlisted schemas. | `tests/backend-security-and-hardening-verification.test.mjs` (Suite 6) | Prompt injection cannot invoke tools; all tools run through bounded Zod schema validation. |
| **THREAT-06** | Elevation of Privilege | AI agent automatically approves its own remediation proposal. | Anti-self-approval rule enforces that `approval.approvedBy` cannot equal any active agent identity (`agent:sentinelops:investigator:v1`). Human operator approval required. | `tests/backend-security-and-hardening-verification.test.mjs` (Suite 6) | Even with approval, remediation actions run only in simulated mode (`REMEDIATION_EXECUTION_MODE=simulate`). |
| **THREAT-07** | Denial of Service | High-volume traffic or oversized payloads exhausting server memory and Upstash Redis quotas. | Ingestion limits enforce max 500 events per batch and max 1MB payload. Sliding-window rate limiting throttles callers (60 req/min viewer, 120 req/min webhook) returning HTTP 429 with `Retry-After`. Upstash driver fails open to PostgreSQL. | `tests/backend-security-and-hardening-verification.test.mjs` (Suite 7) | Free-tier Upstash ceiling of 500k monthly commands monitored by quota tracking widget. |
| **THREAT-08** | Information Disclosure | Sensitive credentials (JWTs, AWS keys, GitHub tokens, Luhn credit cards) leaking into external AI queries or error messages. | `AgentRedactor` regex scrubs credentials recursively before AI provider dispatch. RFC 7807 problem details sanitize server stack traces and internal database errors. | `tests/backend-security-and-hardening-verification.test.mjs` (Suite 8) | Bespoke custom secrets not matching standard regex patterns could theoretically leak if not structured as tokens. |
| **THREAT-09** | Repudiation | Actor denies performing destructive remediation or modifying runbooks. | Append-only database triggers (`trg_audit_events_immutable`) prevent `UPDATE` or `DELETE` on `audit_events`. Every status transition, approval, and simulation is audited with actor, timestamp, and IP. | `tests/backend-security-and-hardening-verification.test.mjs` (Suite 3) | **Residual Risk:** PostgreSQL database administrator with superuser credentials can modify table directly. The audit log is tamper-resistant via triggers, but **not cryptographically immutable** (no Merkle tree / blockchain). |
| **THREAT-10** | Elevation of Privilege | Public demo viewer executing remediation commands or clearing cache in hosted portfolio. | RBAC permission matrix blocks Viewer role with HTTP 403 Forbidden across all mutating endpoints (`/investigations`, `/remediations/*/approve`, `/cache/clear`). Viewer demo uses pre-seeded synthetic fixtures. | `tests/backend-security-and-hardening-verification.test.mjs` (Suite 2) | Public demo users have strictly zero mutation capabilities. |

---

## 3. Honest Statement on Audit Log Immutability

> [!IMPORTANT]
> **Audit Log Immutability Disclosure:**
> While SentinelOps enforces database-level triggers (`trg_audit_events_immutable`) that reject any standard SQL `UPDATE` or `DELETE` operations on the `audit_events` table, **the PostgreSQL audit log is not cryptographically immutable**. A database administrator with `postgres` superuser access or direct access to the underlying storage volume can disable triggers or mutate historical rows. High-assurance cryptographic ledger proofs (e.g. hash-chained block roots or external transparency logs) are designated for future enterprise profiles.

