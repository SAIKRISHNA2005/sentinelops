# Redis Caching, Distributed Rate Limiting & Upstash Quota — Integration Handoff

> **Traceability:** Spec Section 12, ADR-003, ADR-005 Profile H, Appendix Q.3  
> **Authors:** Sai Krishnaa (Backend & Infrastructure Lead), Shylesh Kumar (Frontend & Product Lead)  

---

## 1. Overview & Backend Deliverables (Sai Krishnaa)

This handoff details the backend deliverables completed by **Sai Krishnaa** for multi-driver caching, distributed sliding-window rate limiting, fail-open resilience, and Upstash free-tier quota accounting.

### Completed Artifacts
1. **Typed Contracts & DTOs:** [`packages/contracts/src/cache.ts`](file:///c:/Users/saikr/OneDrive/Desktop/sentinelops/packages/contracts/src/cache.ts)
   - Exported `CacheMode`, `RateLimitTier`, `QuotaStatus`, `CacheStats`, `RateLimitResult`, `RateLimitOptions`, `CACHE_NAMESPACES`, `UPSTASH_FREE_TIER_MONTHLY_COMMANDS`, and `CACHE_DEFAULT_TTLS`.
2. **Canonical Fixture:** [`packages/contracts/fixtures/cache-stats.fixture.json`](file:///c:/Users/saikr/OneDrive/Desktop/sentinelops/packages/contracts/fixtures/cache-stats.fixture.json)
   - Canonical JSON diagnostic fixture representing healthy cache state and Upstash command telemetry.
3. **Multi-Driver Architecture:**
   - [`ICacheDriver`](file:///c:/Users/saikr/OneDrive/Desktop/sentinelops/services/api/src/cache/cache-driver.interface.ts): Common driver interface.
   - [`InMemoryCacheDriver`](file:///c:/Users/saikr/OneDrive/Desktop/sentinelops/services/api/src/cache/in-memory-cache.driver.ts): In-memory driver with sliding-window bucket tracker.
   - [`UpstashRedisDriver`](file:///c:/Users/saikr/OneDrive/Desktop/sentinelops/services/api/src/cache/upstash-redis.driver.ts): Native `fetch`-based Upstash REST driver with 500ms timeout abort and command pipelining.
4. **Domain Services & Controllers:**
   - [`CacheService`](file:///c:/Users/saikr/OneDrive/Desktop/sentinelops/services/api/src/cache/cache.service.ts): Orchestration service with deterministic keyspace (`sentinelops:<domain>:v1:<service>:<env>:<params>`), bounded TTLs (15s to 180s), cache-aside `wrap()`, and complete fail-open resilience (ADR-003).
   - [`RateLimiterService`](file:///c:/Users/saikr/OneDrive/Desktop/sentinelops/services/api/src/cache/rate-limiter.service.ts): Sliding-window rate limiter enforcing 60 req/min for public demo API and 120 req/min for webhook ingestion.
   - [`CacheController`](file:///c:/Users/saikr/OneDrive/Desktop/sentinelops/services/api/src/cache/cache.controller.ts): REST endpoints for cache diagnostics, health checks, and role-governed invalidation.
   - [`CacheModule`](file:///c:/Users/saikr/OneDrive/Desktop/sentinelops/services/api/src/cache/cache.module.ts): Registered in [`AppModule`](file:///c:/Users/saikr/OneDrive/Desktop/sentinelops/services/api/src/app.module.ts).
5. **Cross-Service Invalidation Hooks:**
   - [`ServicesCatalogService`](file:///c:/Users/saikr/OneDrive/Desktop/sentinelops/services/api/src/services-catalog/services.service.ts): Invalidates `sentinelops:services:*` on registration, update, or archive.
   - [`RunbooksService`](file:///c:/Users/saikr/OneDrive/Desktop/sentinelops/services/api/src/runbooks/runbooks.service.ts): Invalidates `sentinelops:runbooks:*` on SOP creation, versioning, or archive.
   - [`RemediationService`](file:///c:/Users/saikr/OneDrive/Desktop/sentinelops/services/api/src/remediation/remediation.service.ts): Invalidates `sentinelops:remediation:*` and `sentinelops:services:*` on remediation execution.

---

## 2. API Contract & Endpoint Signatures

### 2.1 Cache Diagnostics & Quota Telemetry
```http
GET /api/v1/cache/stats
```
- **Access:** Public read-only for diagnostics.
- **Response Format:**
  ```json
  {
    "hits": 1420,
    "misses": 310,
    "writes": 280,
    "deletes": 15,
    "errors": 0,
    "estimatedCommandsUsed": 2025,
    "monthlyQuota": 500000,
    "quotaUsedPercentage": 0.405,
    "quotaStatus": "normal",
    "mode": "in-memory",
    "lastError": null,
    "lastErrorTimestamp": null
  }
  ```

### 2.2 Cache Health & Latency Probe
```http
GET /api/v1/cache/health
```
- **Access:** Public read-only probe.
- **Response Format:**
  ```json
  {
    "status": "healthy",
    "mode": "in-memory",
    "ping": true,
    "latencyMs": 1,
    "quotaUsedPercentage": 0.405
  }
  ```

### 2.3 Clear Cache by Domain or Pattern
```http
POST /api/v1/cache/clear
Headers:
  x-user-role: operator | admin
Body:
{
  "domain": "services" // Optional: "metrics" | "health" | "services" | "runbooks" | "remediation"
}
```
- **Access:** Operator or Admin only (`viewer` role receives `HTTP 403 Forbidden`).

---

## 3. Rate Limiting Response Headers & HTTP 429 Contract

Every public API response automatically returns sliding-window telemetry headers:

| Header | Description | Example |
| :--- | :--- | :--- |
| `X-RateLimit-Limit` | Maximum allowed requests within the active sliding window | `60` |
| `X-RateLimit-Remaining` | Remaining request quota in the active sliding window | `42` |
| `X-RateLimit-Reset` | Epoch timestamp (in seconds) when the oldest request in the window expires | `1793448120` |
| `Retry-After` | (Present only on HTTP 429) Wait time in seconds before retrying | `18` |

### HTTP 429 Problem Details (RFC 7807)
```json
{
  "type": "https://sentinelops.dev/errors/rate-limit-exceeded",
  "title": "Too Many Requests",
  "status": 429,
  "detail": "Public demo API rate limit exceeded (60 req/min). Retry after 18 seconds.",
  "instance": "/api/v1/services"
}
```

---

## 4. Frontend Deliverables (Shylesh Kumar)

Shylesh Kumar has consumed and integrated all backend caching and rate-limiting contracts:

1. **Client-Side Header Consumption & State Management:**
   - [`apps/web/lib/api-client.ts`](file:///c:/Users/saikr/OneDrive/Desktop/sentinelops/apps/web/lib/api-client.ts): Automatically extracts `X-RateLimit-*` and `Retry-After` headers on every fetch call, emitting live updates to listeners.
   - [`apps/web/contexts/RateLimitContext.tsx`](file:///c:/Users/saikr/OneDrive/Desktop/sentinelops/apps/web/contexts/RateLimitContext.tsx): Provides `useRateLimit()` hook with reactive countdown timer for throttled periods.
2. **Interactive Rate Limiting & Cooldown UI:**
   - [`apps/web/components/dashboard/RateLimitBanner.tsx`](file:///c:/Users/saikr/OneDrive/Desktop/sentinelops/apps/web/components/dashboard/RateLimitBanner.tsx): Non-blocking alert with animated countdown progress bar during HTTP 429 cooldowns, and low-quota notification when remaining requests drop below 10.
3. **Upstash Command Quota & Cache Diagnostics Console:**
   - [`apps/web/components/dashboard/UpstashQuotaCard.tsx`](file:///c:/Users/saikr/OneDrive/Desktop/sentinelops/apps/web/components/dashboard/UpstashQuotaCard.tsx): Displays active driver mode badge (`upstash`, `in-memory`, `local`, `disabled`), monthly command usage bar against the 500,000 ceiling, real-time status pill (`NORMAL`, `WARNING`, `EXCEEDED`), hits/misses grid, and role-gated "Invalidate Cache Keys" button.
4. **Client-Side Performance Profiling & Request Deduplication:**
   - [`apps/web/lib/performance-profiler.ts`](file:///c:/Users/saikr/OneDrive/Desktop/sentinelops/apps/web/lib/performance-profiler.ts) & [`PerformanceProfilerCard.tsx`](file:///c:/Users/saikr/OneDrive/Desktop/sentinelops/apps/web/components/dashboard/PerformanceProfilerCard.tsx): In-flight request coalescing to eliminate duplicate simultaneous calls and trace latency percentiles.
5. **Next.js Production Build:**
   - `pnpm --filter @sentinelops/web build` passed cleanly (exit code 0; all 10 routes compiled).
6. **Automated Verification:**
   - [`tests/frontend-throttling-and-rate-limiting-verification.test.mjs`](file:///c:/Users/saikr/OneDrive/Desktop/sentinelops/tests/frontend-throttling-and-rate-limiting-verification.test.mjs): 11 tests passed across 6 suites.

---

## 5. Verification Commands

```powershell
# Run the frontend throttling and rate limiting test suite
node --test tests/frontend-throttling-and-rate-limiting-verification.test.mjs

# Run Next.js production build
pnpm --filter @sentinelops/web build

# Run all automated tests across the workspace
node --test tests/*.test.mjs

# Run universal phase verification
powershell.exe -ExecutionPolicy Bypass -File scripts/verify-phase.ps1
```
