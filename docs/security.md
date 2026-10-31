# SentinelOps Security Architecture & Trust Boundaries

> **Authoritative Specification:** Spec §8.2, §15, Appendix G, Appendix N.5  
> **Authors:** Sai Krishnaa (Backend & Platform Lead)  
> **Status:** Final Implementation  

---

## 1. System Trust Boundaries

SentinelOps implements a defense-in-depth security architecture separating untrusted public browser clients from authoritative backend databases:

```mermaid
flowchart TD
    subgraph Public_Internet["Public Internet (Untrusted)"]
        Browser["Next.js Browser Client (apps/web)"]
    end

    subgraph Edge_Gateway["Edge Gateway & Identity"]
        SupabaseAuth["Supabase Auth (Managed Identity Provider)"]
        NextProxy["Next.js SSR Server Route Handlers"]
    end

    subgraph Application_Core["Application Core (Trusted Compute)"]
        NestApi["NestJS API (services/api)"]
        Worker["Durable Queue Worker (services/worker)"]
    end

    subgraph Data_Storage["Data Storage (Restricted Persistence)"]
        Postgres["PostgreSQL Database (Postgres is Truth)"]
        Redis["Redis (Ephemeral Cache & Rate Limiting Only)"]
    end

    Browser -- "1. Credentials / Refresh" --> SupabaseAuth
    Browser -- "2. Bearer JWT" --> NextProxy
    NextProxy -- "3. Validated Bearer JWT" --> NestApi
    NestApi -- "4. Token Verify & Role Resolution" --> Postgres
    NestApi -- "5. Enqueue Job" --> Postgres
    Worker -- "6. FOR UPDATE SKIP LOCKED" --> Postgres
    NestApi -. "7. Ephemeral Cache / Throttling" .-> Redis
```

---

## 2. Secrets Handling & Zero-Secrets Policy

1. **No Browser Secrets:**
   - Client components and Next.js public bundles receive strictly public configurations (`NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`).
   - The Supabase `service_role` key and database connection passwords are never provided to frontend code.
2. **Authoritative Data Layer Masking:**
   - The database connection pool (`DatabasePool`) sanitizes credentials before logging, ensuring passwords are masked (`******`).
3. **Audit Log Secret Redaction:**
   - The security audit service (`AuditService`) enforces an automated regex redaction pass over all metadata objects. Any fields matching `/token/i`, `/password/i`, `/secret/i`, `/authorization/i`, or `/key/i` are transformed to `[REDACTED]`.

---

## 3. Defense-in-Depth: API Authorization vs. Row-Level Security

SentinelOps leverages a layered security architecture:

1. **Primary Control — NestJS API Guards:**
   - Every incoming HTTP mutation is intercepted by `AuthGuard` (JWT signature, expiration, and audience checks) and `PermissionsGuard` (Appendix A RBAC matrix).
   - Roles and permissions are resolved directly from the PostgreSQL `profiles` table. Client claims are ignored.
2. **Secondary Control — PostgreSQL Row-Level Security (RLS):**
   - Enabled with default-deny across every application table.
   - Restricts direct access via Supabase PostgREST or Realtime channels. Anonymous roles (`anon`) have zero access to business tables. Authenticated users can only read their own profile row (`id = auth.uid()`).
3. **Tertiary Control — Database Triggers:**
   - The `audit_events` table enforces an immutable append-only trigger (`trg_audit_events_immutable`) that raises a PostgreSQL exception on any `UPDATE` or `DELETE` statement.

---

## 4. Threat Model & STRIDE Analysis

SentinelOps maintains an authoritative STRIDE threat model documenting ten prioritized threat categories, associated threat actors, technical mitigations, and automated verification tests:

| Threat ID | Threat Category | Mitigated Component | Mitigation Architecture | Verification Test |
|---|---|---|---|---|
| **THREAT-01** | Spoofing | Webhook Ingestion | HMAC SHA-256 signature verification (`crypto.timingSafeEqual`) | `tests/backend-security-and-hardening-verification.test.mjs` (Suite 2) |
| **THREAT-02** | Spoofing | Public API | Supabase JWKS verification & server-side role resolution | `tests/database-and-auth-verification.test.mjs` |
| **THREAT-03** | Tampering | Audit Log | Append-only database trigger (`trg_audit_events_immutable`) | `tests/backend-security-and-hardening-verification.test.mjs` (Suite 3) |
| **THREAT-04** | Tampering | GitHub Source Adapter | Bounded exact-SHA validation & path traversal rejection | `tests/backend-security-and-hardening-verification.test.mjs` (Suite 7) |
| **THREAT-05** | Repudiation | Remediation Engine | Anti-self-approval rule & SHA-256 parameter hashing | `tests/remediation-and-runbooks-verification.test.mjs` |
| **THREAT-06** | Information Disclosure | Telemetry & LLM | Automated redactor engine (JWTs, AWS, GitHub, credit cards) | `tests/backend-security-and-hardening-verification.test.mjs` (Suite 8) |
| **THREAT-07** | Information Disclosure | Post-Incident Reports | Secure evidence download path sanitization & role gating | `tests/reports-and-evidence-export-verification.test.mjs` |
| **THREAT-08** | Denial of Service | Public API & Ingestion | Sliding-window rate limiter (60/min viewer, 120/min webhook) | `tests/backend-security-and-hardening-verification.test.mjs` (Suite 6) |
| **THREAT-09** | Denial of Service | Background Queue | PostgreSQL transactional queue with `SKIP LOCKED` & lease recovery | `tests/backend-security-and-hardening-verification.test.mjs` (Suite 4) |
| **THREAT-10** | Elevation of Privilege | AI Agent & MCP | Read-only tool allowlist, disabled by default, mutation rejection | `tests/mcp-boundary-verification.test.mjs` |

For full architectural threat analysis, see [`docs/threat-model.md`](file:///c:/Users/saikr/OneDrive/Desktop/sentinelops/docs/threat-model.md).

---

## 5. Sensitive Data Redaction & Prompt Injection Neutrality

1. **Automated Credential Redactor (`Redactor`):**
   - Automatically scrubs sensitive credentials from ingested logs, stack traces, and prompts.
   - Detects and replaces:
     - JWT Bearer tokens: `[REDACTED_JWT]`
     - AWS Access Key IDs: `[REDACTED_AWS_KEY]`
     - GitHub Personal Access Tokens: `[REDACTED_GITHUB_TOKEN]`
     - Database Connection Strings: `postgres://[REDACTED_DB_CREDENTIALS]@...`
     - Email Addresses: `[REDACTED_EMAIL]`
     - Luhn-Valid Credit Card Numbers: `[REDACTED_CREDIT_CARD]`
2. **Adversarial Prompt Injection Boundary Isolation:**
   - All untrusted user, alert, and telemetry strings are enclosed in explicit structural boundary tags:
     `[USER_SUBMITTED_INPUT] ... [/USER_SUBMITTED_INPUT]`
   - Direct system prompt manipulation, instruction overrides, and delimiters inside untrusted blocks are evaluated strictly as passive string data, preventing prompt escapes.

---

## 6. Model Context Protocol (MCP) Boundary Isolation

SentinelOps implements a dormant-by-default, read-only Model Context Protocol (MCP) server scaffold (`services/mcp/`):
- **Architectural Policy (ADR-007):** MCP is locked to read-only diagnostic tools. Mutating actions (e.g. executing runbooks or approving remediation) via MCP are rejected by architectural contract.
- **Local Transport:** Uses local `stdio` transport binding only. Network listener ports are disabled.
- **Revocation Check:** Checks agent identity and revocation state before executing allowlisted tools.
- **Activation Safeguard:** Controlled via `MCP_ENABLED=false` by default.

For operational and architectural details, see [`docs/mcp.md`](file:///c:/Users/saikr/OneDrive/Desktop/sentinelops/docs/mcp.md) and [`docs/adr/ADR-007-read-only-model-context-protocol-boundary.md`](file:///c:/Users/saikr/OneDrive/Desktop/sentinelops/docs/adr/ADR-007-read-only-model-context-protocol-boundary.md).

---

## 7. Failure Lab & Resilience Verification (Appendix P.5)

To guarantee high availability and fault tolerance across all execution profiles (H, L, E), SentinelOps implements 29 canonical failure scenarios:
- **Database & Cache Outages:** Bounded degradation, fail-open rate limiting, and zero HTTP 500 crashes during Redis downtime.
- **LLM Provider Failures:** Auth cooldown tripping with zero retries, sliding-window rate limit retries with exponential backoff, and deterministic fallback.
- **Worker & Queue Failures:** Lease expiration recovery, graceful shutdown draining, and duplicate job delivery deduplication.
- **Remediation & Runbook Edge Cases:** Expiry enforcement, anti-self-approval blocks, and version invalidation.

All 29 scenarios are documented in [`docs/failure-lab.md`](file:///c:/Users/saikr/OneDrive/Desktop/sentinelops/docs/failure-lab.md), validated by [`scripts/check-failure-lab.mjs`](file:///c:/Users/saikr/OneDrive/Desktop/sentinelops/scripts/check-failure-lab.mjs), and verified in automated tests (`tests/failure-lab-verification.test.mjs`).

---

## 8. Honest Security Disclosure: PostgreSQL Audit Log Immutability

> [!NOTE]
> **PostgreSQL Audit Log Immutability Disclosure:**
> Application-level SQL tampering of the `audit_events` table is prevented via the PostgreSQL database trigger `trg_audit_events_immutable`, which aborts any `UPDATE` or `DELETE` attempt.
> However, SentinelOps makes an honest engineering distinction: **this is not a cryptographically immutable ledger**. A database superuser or cloud platform administrator with root access to Supabase/PostgreSQL retains the technical capability to disable triggers or alter rows. For true cryptographic immutability, external write-once ledger services (such as AWS QLDB or signed Merkle log trees) would be required.
