# Team Handoff: Core Services & Incident Lifecycle Engine

> **Author:** Sai Krishnaa (Backend & Platform Lead)  
> **Recipient:** Shylesh Kumar (Frontend & Product Lead)  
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

## 4. Action Items for Shylesh Kumar (Frontend Lead)

1. **Badge Component Update (`apps/web/components/ui/Badge.tsx`):**
   - The contract `IncidentStatus` now includes `'open'` and `'acknowledged'`.
   - Update `StatusBadge` in `apps/web/components/ui/Badge.tsx` to define styles for the new statuses:
     - `open`: `'bg-zinc-950/80 text-zinc-200 border-zinc-700/60'`
     - `acknowledged`: `'bg-blue-950/80 text-blue-200 border-blue-700/60'`
2. **Service Catalog UI:**
   - Consume `GET /api/v1/services` to display monitored service cards with tier filters.
3. **Incident Workspace State Transitions:**
   - Integrate legal transition buttons using `LEGAL_INCIDENT_TRANSITIONS[incident.status]`.
   - Include modal prompt for `resolutionSummary` when resolving and `reason` when reopening.
   - Attach active `incident.version` in transition requests to handle optimistic locking (409 Conflict prompt).
4. **Timeline Feed:**
   - Consume `GET /api/v1/incidents/:id/events` to render the incident audit trail.

