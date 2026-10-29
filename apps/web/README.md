# @sentinelops/web

> **Service Scope:** Next.js 15+ App Router Operations Console  
> **Lead Owner:** Shylesh Kumar (Frontend & Product Lead)  
> **Port:** 3000 (binds strictly to 127.0.0.1)  
> **Traceability:** Spec §5, §19, Appendix E.1  

---

## Overview

The `@sentinelops/web` service is the primary human-in-the-loop operations console for SentinelOps. It renders incident investigation timelines, telemetry radar displays, synthetic demo scenario triggers, and role-gated approval controls.

## Development

```powershell
# Run local dev server
pnpm --filter @sentinelops/web dev

# Build standalone production image
pnpm --filter @sentinelops/web build
```

## Environment Variables

See `apps/web/.env.example` for public environment variables.

