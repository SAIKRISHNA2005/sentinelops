# Redis Caching, Distributed Rate Limiting & Upstash Quota — Integration Handoff

> **Traceability:** Spec Section 12, ADR-003, ADR-005 Profile H, Appendix Q.3  
> **Authors:** Sai Krishnaa (Backend & Infrastructure Lead)  
> **Audience:** Shylesh Kumar (Frontend & Product Lead)  

---

## 1. Overview & Backend Deliverables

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
6. **Automated Verification:**
   - [`tests/redis-caching-and-rate-limiting-verification.test.mjs`](file:///c:/Users/saikr/OneDrive/Desktop/sentinelops/tests/redis-caching-and-rate-limiting-verification.test.mjs): 25 passing tests verifying keyspace generation, fail-open resilience, cache-aside read/write, invalidation hooks, sliding-window rate limiting, Upstash quota accounting, and RBAC negative paths.
   - **Workspace Test Baseline:** 393 tests passing across 158 suites with zero failures.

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
- **Response Format:**
  ```json
  {
    "success": true,
    "clearedKeysCount": 4,
    "timestamp": "2026-10-31T19:35:00.000Z"
  }
  ```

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
When the client exceeds the window quota (e.g. > 60 req/min for public demo endpoints), the API responds with:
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

## 4. Frontend Integration Guidance for Shylesh Kumar

1. **Header-Aware Client Throttling UX:**
   - In [`apps/web`](file:///c:/Users/saikr/OneDrive/Desktop/sentinelops/apps/web), read `res.headers.get('x-ratelimit-remaining')` to display subtle rate limit indicators when remaining requests drop below 10.
   - When receiving `HTTP 429`, extract `Retry-After` header and display a non-blocking toast with an animated countdown timer rather than an unhandled error screen.
2. **Cache & Quota Diagnostics Surface:**
   - In the settings/admin area, consume `GET /api/v1/cache/stats` to render a visual Upstash Quota widget (progress bar showing command usage against the 500,000 monthly limit, tinted green for `<80%`, amber for `80-95%`, and red for `>95%`).
   - Provide an "Invalidate Domain Cache" button for operators with confirmation dialog.
3. **Performance Profiling & Deduplication:**
   - Frontend SWR/React Query hooks should utilize the standard TTLs (`CACHE_DEFAULT_TTLS`) to match backend cache lifetimes and minimize redundant requests.

---

## 5. Verification & Health Commands

```powershell
# Run the Redis caching and rate limiting test suite
node --test tests/redis-caching-and-rate-limiting-verification.test.mjs

# Run all automated tests across the workspace
node --test tests/*.test.mjs

# Run universal phase verification
powershell.exe -ExecutionPolicy Bypass -File scripts/verify-phase.ps1
```

