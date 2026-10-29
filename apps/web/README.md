# @sentinelops/web

> **Service Scope:** Next.js 15+ App Router Operations Console  
> **Lead Owner:** Shylesh Kumar (Frontend & Product Lead)  
> **Port:** 3000 (binds strictly to 127.0.0.1)  
> **Traceability:** Spec §5, §10, §19, Appendix E.1  

---

## Overview

The `@sentinelops/web` service is the primary human-in-the-loop operations console for SentinelOps. It renders incident investigation timelines, monitored service catalog registries, synthetic demo scenario triggers, and role-gated approval controls.

## Application Screens & Routing

1. **Dashboard & Operations Overview (`/`):** Primary command console displaying active system telemetry, service health strip, and recent incident cards.
2. **Monitored Services Catalog (`/services`):** Microservices catalog supporting SLA uptime metrics, tier filtering (`tier-1`, `tier-2`, `tier-3`), real-time search, and fallback fixtures for Profile H.
3. **Incident Command Grid (`/incidents`):** Filterable incident table with multi-status filters (`open`, `acknowledged`, `investigating`, `identified`, `mitigating`, `resolved`), severity indicators, and responder assignment chips.
4. **Incident Workspace & Detail (`/incidents/[id]`):** Deep-dive workspace featuring Appendix B.1 state machine transitions, Resolution Modal, Reopen Modal, Responder Assignment Modal, Timeline Activity Journal feed, and HTTP 409 Optimistic Concurrency recovery.
5. **Console Authentication & Demo Personas (`/login`):** Accessible authentication portal with instant one-click login for Viewer, Responder, and Admin synthetic personas.

## Data Fetching Architecture

- **Primary API Client (`apps/web/lib/api-client.ts`):** Typed fetch client interfacing with NestJS API at `NEXT_PUBLIC_API_URL` (`http://127.0.0.1:3001/api/v1`).
- **Profile H Fallback Fixtures:** In hosted or static demo mode, API calls gracefully fall back to synthetic fixtures from `@sentinelops/contracts`, ensuring zero broken views.
- **Session Authentication:** Context-driven via `AuthContext.tsx`, managing active user session tokens and instant role switching.

## Development

```powershell
# Run local dev server
pnpm --filter @sentinelops/web dev

# Build standalone production image
pnpm --filter @sentinelops/web build
```
