# SentinelOps Authentication & RBAC Architecture

> **Authoritative Specification:** Spec §8.1, §24.3, Appendix A, Appendix N.5  
> **Authors:** Sai Krishnaa (Backend & Platform Lead)  
> **Status:** Final Implementation  

---

## 1. Authentication Flow & Sequence

SentinelOps uses Supabase Auth as the primary identity provider. User credentials and password hashes are never handled directly by application code. Authentication tokens are verified server-side using public JSON Web Key Sets (JWKS).

```mermaid
sequenceDiagram
    autonumber
    actor User as Engineer / Viewer
    participant Web as Next.js Console (apps/web)
    participant Supabase as Supabase Auth Service
    participant API as NestJS Backend (services/api)
    participant DB as PostgreSQL Database

    User->>Web: Navigate to /login & enter credentials
    Web->>Supabase: signInWithPassword(email, password)
    Supabase-->>Web: Return Session { access_token (JWT), refresh_token }
    
    User->>Web: Perform action (e.g., view incidents or approve remediation)
    Web->>API: HTTP Request + Header: Authorization: Bearer <access_token>
    
    rect rgb(20, 30, 45)
        Note over API: AuthGuard & Token Verification
        API->>API: Parse JWT Header (kid, alg) & Payload (sub, exp, aud, iss)
        API->>Supabase: Fetch /auth/v1/.well-known/jwks.json (Cached)
        API->>API: Verify cryptographic signature, expiry, and audience ('authenticated')
    end

    rect rgb(30, 40, 25)
        Note over API,DB: Authoritative Profile & Role Resolution
        API->>DB: SELECT role, permissions FROM profiles WHERE id = sub
        DB-->>API: Return { role: 'responder' | 'admin' | 'viewer' }
        Note over API: Client claims ignored; Role resolved strictly from DB
    end

    rect rgb(45, 25, 25)
        Note over API: PermissionsGuard Evaluation (Appendix A)
        API->>API: Evaluate @RequirePermission against user permissions
        alt Permission Granted
            API->>DB: Execute query / domain service operation
            DB-->>API: Return query results
            API-->>Web: HTTP 200 OK + JSON payload
        else Permission Denied
            API->>DB: INSERT INTO audit_events (action: 'authz.denied', outcome: 'denied')
            API-->>Web: HTTP 403 Forbidden (RFC 7807 Problem Details)
        end
    end
```

---

## 2. Role-Based Access Control (RBAC) Permission Matrix

In accordance with Spec Appendix A, SentinelOps enforces policy-driven access controls. Actions are checked via granular permission strings:

| Permission | Viewer | Responder | Admin | Operational Notes |
| :--- | :---: | :---: | :---: | :--- |
| `incident:read` | ✅ | ✅ | ✅ | Read incident details, metrics, and timeline |
| `incident:create` | ❌ | ✅ | ✅ | Create new incident from manual triage |
| `incident:update` | ❌ | ✅ | ✅ | Update severity, title, or hypothesis (audited) |
| `incident:assign` | ❌ | ✅ | ✅ | Assign responder ownership |
| `incident:transition` | ❌ | ✅ | ✅ | Progress status: investigating → mitigating → resolved |
| `incident:resolve` / `reopen` | ❌ | ✅ | ✅ | Requires structured resolution summary |
| `incident:comment` | ❌ | ✅ | ✅ | Add commentary to incident log |
| `service:read` | ✅ | ✅ | ✅ | View service catalog and dependencies |
| `service:write` / `archive` | ❌ | ❌ | ✅ | Service lifecycle modifications (Admin only) |
| `telemetry:query` | ✅ | ✅ | ✅ | Bounded Loki/Prometheus telemetry queries |
| `investigation:read` | ✅ | ✅ | ✅ | View evidence graph, tools called, and hypotheses |
| `investigation:start` / `cancel` | ❌ | ✅ | ✅ | Dispatch LangGraph AI investigation workflow |
| `runbook:read` | ✅ | ✅ | ✅ | View operational runbooks |
| `runbook:write` | ❌ | ✅ | ✅ | Creates an immutable `runbook_versions` entry |
| `remediation:propose` | ❌ | ✅ | ✅ | Generate structured remediation action |
| `remediation:approve` / `reject` | ❌ | Policy | Policy | Regulated by `APPROVAL_POLICY` (`self_approve_allowed`) |
| `remediation:execute` | ❌ | Policy | Policy | Requires unexpired approved proposal (Simulated mode only) |
| `verification:run` | ❌ | ✅ | ✅ | Post-action synthetic metric evaluation |
| `report:read` | ✅ | ✅ | ✅ | View post-mortem reports |
| `report:edit` | ❌ | ✅ | ✅ | Edit post-mortem markdown sections |
| `demo:run_scenario` | ❌ | ✅ | ✅ | Trigger synthetic failure scenarios |
| `demo:reset` | ❌ | ❌ | ✅ | Reset synthetic fixtures (Admin only, audited) |
| `settings:read_providers` | ❌ | ❌ | ✅ | View AI provider health (Secrets redacted) |
| `settings:write` | ❌ | ❌ | ✅ | Update integration limits and policies |
| `user:manage_roles` | ❌ | ❌ | ✅ | Admin role modification; self-role update is blocked |
| `audit:read` | ❌ | ❌ | ✅ | Access append-only security audit log |

---

## 3. Token Troubleshooting & Resilience

1. **Token Expiration (`401 Unauthorized`):**
   - Supabase access tokens expire after 3600 seconds (1 hour).
   - The Next.js frontend automatically exchanges refresh tokens via `@supabase/ssr`.
2. **Audience Mismatch:**
   - Supabase tokens declare `aud: 'authenticated'`. Tokens generated for other projects or services are rejected.
3. **Tampered Signature:**
   - Any modification of the JWT payload or signature is rejected with RFC 7807 problem details (`https://sentinelops.dev/errors/unauthorized`).
4. **JWKS Cache Strategy:**
   - The NestJS API caches the project's public keys in memory for up to 24 hours, automatically evicting and refreshing keys if an unknown `kid` is encountered.

