# Team Handoff: Core Services & Incident Lifecycle Engine

> **Author:** Sai Krishnaa (Backend & Platform Lead) & Shylesh Kumar (Frontend & Product Lead)  
> **Topic:** Service Registry API, Incident Lifecycle State Machine, Timeline Events, and Idempotency  

---

## 1. Overview of Delivered Scope

Sai Krishnaa has implemented and verified the backend service catalog, the formal incident lifecycle state machine (Spec §6, §8.4, Feature 4, Appendix B.1), timeline event journal, reopen tracking, audit logging, and database-backed idempotency protection.

All deliverables adhere to the canonical data invariants (Appendix Q.3):
- Strict ISO-8601 UTC timestamps with `Z` suffix.
- Primary keys formatted as UUID v4.
- Sequential incident numbers formatted as `INC-\d{4}`.
- Concurrency protected via integer `version` (HTTP 409 on conflict).
- Soft deletion via `archived_at` timestamp.

---

## 2. Updated Shared Contracts (`@sentinelops/contracts`)

The shared contracts package (`packages/contracts/src/incidents.ts`) has been updated and re-exported:

### Incident Lifecycle Statuses & State Machine
```typescript
export type IncidentStatus =
  | 'open'
  | 'acknowledged'
  | 'investigating'
  | 'identified'
  | 'mitigating'
  | 'resolved';

export const LEGAL_INCIDENT_TRANSITIONS: Record<IncidentStatus, readonly IncidentStatus[]> = {
  open: ['acknowledged', 'investigating', 'resolved'],
  acknowledged: ['investigating', 'mitigating', 'resolved'],
  investigating: ['identified', 'mitigating', 'resolved'],
  identified: ['mitigating', 'resolved'],
  mitigating: ['resolved'],
  resolved: ['open'], // Reopen transition
};
```

### Services Catalog DTOs
```typescript
export type ServiceTier = 'tier-1' | 'tier-2' | 'tier-3';

export interface ServiceSummary {
  id: string; // UUID v4
  name: string; // lowercase slug (e.g., 'checkout-service')
  tier: ServiceTier;
  environment?: EnvironmentName;
  repositoryUrl?: string;
  repositoryName?: string;
  description?: string;
  dependencies?: string[];
  version?: number;
  createdAt?: string;
  updatedAt?: string;
  archivedAt?: string;
}

export interface ServiceDetail extends ServiceSummary {
  tier: ServiceTier;
  environment: EnvironmentName;
  version: number;
  dependencies: string[];
  activeIncidentCount?: number;
}
```

### Incident State Machine & Timeline DTOs
```typescript
export interface TransitionIncidentDto {
  toStatus: IncidentStatus;
  version: number; // Concurrency check
  reason?: string; // Required when reopening (resolved -> open)
  resolutionSummary?: string; // Required when resolving (* -> resolved)
}

export interface AssignIncidentDto {
  assigneeId: string;
  assigneeName?: string;
  version: number;
}

export interface CreateIncidentCommentDto {
  comment: string;
}

export interface IncidentTimelineEvent {
  id: string;
  incidentId: string;
  type: 'status_change' | 'assignment' | 'comment' | 'reopen';
  actor: string;
  actorId?: string;
  description: string;
  metadata?: Record<string, unknown>;
  createdAt: string;
}

export interface IncidentReopenRecord {
  id: string;
  incidentId: string;
  reopenedBy: string;
  reason: string;
  createdAt: string;
}
```

---

## 3. REST Endpoints Implemented

### Services Catalog Endpoints (`/api/v1/services`)
- `GET /api/v1/services`: List active services. Supports query parameters `includeArchived=true` and `tier=tier-1`.
- `GET /api/v1/services/:id`: Retrieve single service detail by UUID. Returns 404 if not found or soft-deleted.
- `POST /api/v1/services`: Register new service. Enforces unique lowercase slug name and valid tier. Requires `admin` or `operator` role.
- `PUT /api/v1/services/:id`: Update service metadata with optimistic concurrency checking (`version`). Requires `admin` or `operator` role.
- `DELETE /api/v1/services/:id`: Soft-delete service by setting `archivedAt` timestamp. Requires `admin` role.

### Incidents & Lifecycle Endpoints (`/api/v1/incidents`)
- `GET /api/v1/incidents`: Query incidents with optional filters (`status`, `severity`, `serviceId`).
- `GET /api/v1/incidents/:id`: Retrieve incident detail including assignee and resolution summary.
- `POST /api/v1/incidents`: Create incident. Automatically initializes timeline with creation event.
- `POST /api/v1/incidents/:id/transition`: Transition incident through legal state machine.
  - Rejects arbitrary status transitions with 400 Bad Request.
  - Rejects stale writes with 409 Conflict.
  - Requires `resolutionSummary` for transition to `resolved`.
  - Requires `reason` for transition from `resolved` to `open`.
- `POST /api/v1/incidents/:id/assign`: Assign incident to responder. Appends `assignment` event to timeline.
- `POST /api/v1/incidents/:id/comments`: Add responder commentary. Appends `comment` event to timeline.
- `GET /api/v1/incidents/:id/events`: Retrieve chronological audit timeline for incident.
- `GET /api/v1/incidents/:id/reopens`: Retrieve historical reopen justifications.

### Idempotency Protection
All mutation endpoints (`POST`, `PUT`, `PATCH`) support the `Idempotency-Key` HTTP header:
- Repeated requests with the identical key and identical payload return the cached response without re-executing business logic.
- Sending the identical key with a conflicting payload immediately throws HTTP 409 Conflict (`IDEMPOTENCY_CONFLICT`).

---

## 4. Completed Frontend Scope & Integration Verification (Shylesh Kumar)

Shylesh Kumar has implemented, styled, and verified the complete frontend experience consuming the services catalog and incident lifecycle API:

1. **Badge Component Updates (`apps/web/components/ui/Badge.tsx`):**
   - Implemented styling tokens for all 6 lifecycle states (`open`, `acknowledged`, `investigating`, `identified`, `mitigating`, `resolved`).
   - Implemented `TierBadge` supporting `tier-1`, `tier-2`, and `tier-3`.
2. **Monitored Services Catalog View (`apps/web/app/services/page.tsx`):**
   - Registry view displaying service cards, SLA tiers, environment badges, and topology dependencies.
   - Interactive tier filter (`all`, `tier-1`, `tier-2`, `tier-3`) and real-time keyword search.
   - Overview metrics banner: Total Services, Tier-1 Mission Critical count, and Total Dependencies count.
   - Full empty state, animated shimmer loading skeleton, and RFC 7807 error recovery.
3. **Global Navigation (`apps/web/components/navigation/Navbar.tsx`):**
   - Added active navigation link to `/services` with active state styling.
4. **Incident Command Grid View (`apps/web/app/incidents/page.tsx`):**
   - Extended status filter to include `open` and `acknowledged`.
   - Added Assignee column to grid table.
   - Keyword search filter across incident number, title, and service name.
5. **Incident Investigation Workspace (`apps/web/app/incidents/[id]/page.tsx`):**
   - Lifecycle state machine transition toolbar rendering allowed actions from `LEGAL_INCIDENT_TRANSITIONS`.
   - Resolution Modal dialog enforcing mandatory `resolutionSummary` input.
   - Reopen Modal dialog enforcing mandatory `reason` justification.
   - Assignee modal dialog allowing reassigning incidents.
   - Interactive Timeline Activity Journal with real-time comment submission form.
   - Optimistic concurrency conflict alert banner with "Reload Latest State" recovery button.
   - Role-based action gating (disables transition, assign, comment, and remediation for `viewer` role).
6. **Strongly Typed ApiClient Extensions (`apps/web/lib/api-client.ts`):**
   - Added `getServices`, `getServiceById`, `transitionIncident`, `assignIncident`, `addIncidentComment`, `getIncidentEvents`, and `getIncidentReopens`.
7. **Verification Evidence:**
   - Production Next.js 15 App Router build succeeded with exit code 0 (`pnpm --filter @sentinelops/web build`).
   - Frontend verification suite `tests/frontend-services-and-incidents-verification.test.mjs` passed (15/15 tests).
   - Monorepo test baseline: **173 tests passing across 61 test suites** with zero failures.
