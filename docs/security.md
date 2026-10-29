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

