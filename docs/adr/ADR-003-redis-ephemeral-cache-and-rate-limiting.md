# ADR-003: Redis Non-Authoritative Cache & Distributed Rate Limiting

> **Status:** Accepted  
> **Milestone:** Architecture & Service Boundaries  
> **Decider:** Sai Krishnaa (Backend & Platform Lead)  
> **Consulted:** Shylesh Kumar (Frontend & Product Lead)  
> **Traceability:** Spec §4.2, §12, §24.2  
> **Date:** 2026-10-28  

---

## Context & Problem Statement

To protect the public demo API from denial-of-service abuse and accelerate dashboard reads without overloading free-tier Supabase compute, SentinelOps requires a fast caching and rate-limiting layer.

In Profile H, the project uses Upstash Redis (Serverless Free Plan, 500,000 commands/month). In Profile L, the project runs a dedicated local Redis container.

We must decide: How to structure Redis caching and rate-limiting so that Upstash command limits are conserved, and Redis outages never break core API workflows.

---

## Decision Drivers

1. **Graceful Outage Fallback:** A network failure or complete outage of Redis must never cause an HTTP 500 error on core read/write endpoints.
2. **Quota Conservation:** Upstash free tier (500k commands/mo) must not be exhausted by excessive polling or unnecessary key lookups.
3. **Sliding-Window Rate Limiting:** Enforce strict API throttling across public viewer requests and high-frequency webhook endpoints.

---

## Considered Options

- **Option A:** Authoritative In-Memory Session & Queue Storage in Redis.
- **Option B:** Non-Authoritative Ephemeral Cache with Direct DB Fallback & Sliding-Window Rate Limiter.
- **Option C:** In-Memory Node.js Cache without Redis.

---

## Decision Outcome

**Chosen Option: Option B — Non-Authoritative Ephemeral Cache with DB Fallback.**

### Implementation Rules:
1. **Cache Read Pattern:**
   ```typescript
   async getServiceHealth(serviceId: string): Promise<ServiceHealth> {
     try {
       const cached = await this.redis.get(`health:${serviceId}`);
       if (cached) return JSON.parse(cached);
     } catch (err) {
       this.logger.warn(`Redis cache read failed, falling back to database: ${err.message}`);
     }
     const fresh = await this.servicesRepo.findById(serviceId);
     this.safeCacheSet(`health:${serviceId}`, JSON.stringify(fresh), 30); // 30s TTL
     return fresh;
   }
   ```
2. **Sliding-Window Rate Limiting:**
   - Public Demo API: Max 60 requests/minute per IP.
   - Webhook Ingestion: Max 120 requests/minute per source.
   - Implemented via atomic Redis script (`ZADD`, `ZREMRANGEBYSCORE`, `ZCARD`).
3. **Outage Resilience Guarantee:**
   If Redis commands throw a connection error or timeout (>500ms):
   - Cache misses are assumed.
   - Rate limiters fail open for non-critical reads with a logged alert.
   - Critical writes proceed directly to PostgreSQL.

---

## Pros & Cons

### Pros
- Eliminates single point of failure: Application continues functioning during Redis downtime.
- Upstash command budget stays well below 500k/mo through debouncing and modest 30s–60s TTLs.
- Protects downstream database compute from burst traffic.

### Cons
- Temporary latency increase during Redis outages as all requests hit PostgreSQL.

