# Team Handoff: Database Migrations, RLS & Authentication Engine

> **Author:** Sai Krishnaa (Backend & Platform Lead)  
> **Recipient:** Shylesh Kumar (Frontend & Product Lead)  
> **Topic:** Database Schema, Supabase Auth Integration, RBAC Permissions, and API Contracts  

---

## 1. Overview of Delivered Scope

Sai Krishnaa has implemented and verified the backend database foundation, PostgreSQL Row-Level Security (RLS), Supabase Auth verification, append-only security audit triggers, and durable queue schemas.

This document details the shared contracts, endpoints, and fixtures ready for Shylesh Kumar's frontend authentication implementation.

---

## 2. Updated Shared Contracts (`@sentinelops/contracts`)

The shared contracts package exports the following typed definitions:

### Authentication & Profiles (`packages/contracts/src/auth.ts`)
```typescript
export interface UserProfile {
  id: string; // UUID v4 (Supabase Auth user ID)
  email: string;
  displayName: string;
  role: UserRole; // 'admin' | 'responder' | 'viewer'
  avatarUrl?: string;
  createdAt: string; // ISO-8601 UTC
  updatedAt: string; // ISO-8601 UTC
}

export interface UserIdentity {
  id: string; // UUID v4
  email: string;
  role: UserRole;
  permissions: string[];
  displayName?: string;
}

export interface UpdateUserRoleDto {
  role: UserRole;
  reason: string;
}
```

### RBAC Permission Matrix (`packages/contracts/src/permissions.ts`)
```typescript
import { getPermissionsForRole, hasPermission, ROLE_PERMISSIONS_MAP } from '@sentinelops/contracts';

// Example client check
const canApprove = hasPermission(user.role, 'remediation:approve');
```

---

## 3. Backend Endpoints Available for Frontend Integration

### `GET /api/v1/me`
- **Authentication:** `Authorization: Bearer <supabase_access_token>`
- **Response Format:**
```json
{
  "id": "00000000-0000-0000-0000-000000000002",
  "email": "responder@sentinelops.test",
  "role": "responder",
  "displayName": "Incident Responder",
  "permissions": [
    "incident:read",
    "incident:create",
    "incident:update",
    "remediation:propose",
    "remediation:approve"
  ]
}
```

### `PATCH /api/v1/users/:id/role` (Admin Only)
- **Headers:** `Authorization: Bearer <admin_token>`
- **Payload:** `{ "role": "responder", "reason": "Promoted to incident responder" }`
- **Guards:** Cannot modify own role (returns 400 Bad Request). Returns 403 Forbidden for non-admin users.

---

## 4. Test Fixtures for Frontend UI Development

The following synthetic fixtures are available in `packages/contracts/src/fixtures/`:
1. `user-profiles.fixture.json`: Pre-seeded profiles for `viewer@sentinelops.test`, `responder@sentinelops.test`, and `admin@sentinelops.test`.
2. `jwks.fixture.json`: Synthetic JWKS keys for local development without live Supabase cloud connectivity.

---

## 5. Instructions for Shylesh Kumar's Workstream

1. **Frontend Client Setup (`apps/web/`):**
   - Consume `@supabase/ssr` to handle browser login, session storage, and cookie exchange.
   - Configure public environment variables in `apps/web/.env.local` using placeholders:
     - `NEXT_PUBLIC_SUPABASE_URL=http://localhost:54321`
     - `NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJ...`
   - **Critical Security Constraint:** Never expose `SUPABASE_SERVICE_ROLE_KEY` or database connection strings to `apps/web`.
2. **API Client Integration:**
   - Update `apps/web/lib/api-client.ts` to attach the Supabase session token:
     `headers['Authorization'] = 'Bearer ' + session.access_token`.
3. **Role-Aware UI:**
   - Use `GET /api/v1/me` upon session initialization to populate user state and toggle UI capabilities based on permissions.

---

## 6. Shylesh Kumar's Frontend Authentication Implementation & Evidence

> **Author:** Shylesh Kumar (Frontend & Product Lead)  
> **Topic:** Auth UI, Session State, Role-Aware Layouts, and Verification Evidence  

### Delivered Scope
1. **Authentication State & Context (`apps/web/contexts/AuthContext.tsx`):**
   - Implemented `AuthProvider` and `useAuth()` hook managing active user session, token attachment, and role switching.
   - Initialized with default `viewer` profile (`viewer@sentinelops.test`) conforming to Spec §24.2 public viewer policy.
   - Synchronizes selected demo role to `localStorage` (`sentinelops_auth_role`) for seamless navigation across routes.
   - Integrated `can(permission)` checking against the authoritative `ROLE_PERMISSIONS_MAP`.
2. **Accessible Authentication Page (`apps/web/app/login/page.tsx`):**
   - High-contrast console authentication interface (`/login`).
   - Standard credentials entry form with WCAG 2.1 AA accessible labels, ARIA landmarks, and status alerts.
   - Fast-login presets for all 3 demo personas (`viewer`, `responder`, `admin`) with instant feedback.
   - Truthful fixture notice (`[SYNTHETIC AUTH CONSOLE]`) distinguishing simulated auth from production cloud accounts.
3. **Role-Aware Navigation & Header (`apps/web/components/navigation/Navbar.tsx`):**
   - Dynamic user avatar and role indicator in the top navbar.
   - Interactive `RoleSwitcher` dropdown allowing reviewers and visitors to test Viewer, Responder, and Admin perspectives instantly.
   - Direct link to `/login` to view or switch active credentials.
4. **Remediation Action Gating (`apps/web/components/remediation/ActionGateButton.tsx`):**
   - Connected directly to `useAuth()` to dynamically disable mutation buttons when the active role is `viewer`.
   - Displays truthful contract disclaimer tooltip: *"Public Viewer access is read-only by contract (Spec §24.2)."*
5. **Incident Detail Page Dynamic Integration (`apps/web/app/incidents/[id]/page.tsx`):**
   - Incident triage and simulated remediation controls dynamically react to the active session role.

### Verification Evidence
- **Automated Tests:** `pnpm test` executed with 147/147 passing tests across 51 suites.
  - Dedicated suite `tests/frontend-auth-verification.test.mjs` verifying auth context, login accessibility, role switcher, and negative gating paths.
- **Production Build:** `pnpm build` exited with code 0 (all 6 static/dynamic routes compiled).
- **Doc Integrity:** `node scripts/check-docs.mjs` exited with code 0 (9/9 docs passed).
- **Zero Secrets:** Verified no private tokens, database credentials, or service role keys in client source code.

