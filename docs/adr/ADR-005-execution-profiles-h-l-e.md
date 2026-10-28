# ADR-005: Triple Execution Profiles Architecture (Profile H / Profile L / Profile E)

> **Status:** Accepted  
> **Milestone:** Architecture & Service Boundaries  
> **Decider:** Sai Krishnaa (Backend & Platform Lead)  
> **Consulted:** Shylesh Kumar (Frontend & Product Lead)  
> **Traceability:** Spec §4, §20, §24.2, Appendix O  
> **Date:** 2026-10-28  

---

## Context & Problem Statement

SentinelOps must satisfy two competing demands:
1. It must run permanently as a **zero-cost ($0) hosted public portfolio demonstration** accessible to hiring managers, reviewers, and developers on the public web.
2. It must demonstrate an **operations-grade, multi-service backend with real durable job workers, distributed telemetry stacks (Prometheus, Loki, Tempo), and crash recovery** without incurring cloud infrastructure bills.

Free-tier hosted platforms impose sharp physical constraints: Render Free has no background worker services and spins down after 15 minutes; Supabase Free pauses after 7 days; Upstash Free limits commands to 500k/month; AWS charges for running instances.

We must decide: How to structure the application's runtime architecture to bridge this gap without dual codebases or fabricated claims.

---

## Decision Drivers

1. **Zero-Spend Ceiling ($0 Budget):** Hosted public deployment must never incur cloud charges or require paid upgrades.
2. **Honesty & Truthful Evidence:** The public demo must never claim an always-on background worker is running if hosted on Render Free.
3. **Full System Reproducibility:** Reviewers must be able to run `docker compose up` locally to inspect the full distributed telemetry and worker stack.
4. **Single Unified Codebase:** Core business logic and shared TypeScript contracts must remain identical across all deployment targets.

---

## Considered Options

- **Option A:** Single Hosted Deployment on Paid Cloud (AWS ECS / EKS) with monthly ongoing costs.
- **Option B:** Single Local-Only Deployment (Docker Compose) with no public web demo.
- **Option C:** Triple Execution Profiles (Profile H Hosted Portfolio, Profile L Local Complete, Profile E Optional EC2).

---

## Decision Outcome

**Chosen Option: Option C — Triple Execution Profiles (Profile H / Profile L / Profile E).**

The platform detects its active profile via the `DEMO_EXECUTION_PROFILE` environment variable and configures its components accordingly:

```
┌─────────────────────────────────────────────────────────────────────────────────┐
│ PROFILE H: Hosted Public Portfolio (Vercel + Render + Supabase + Upstash)        │
│ • Target: Public web demonstration at $0 monthly cost.                          │
│ • Worker Process: Disabled (WORKER_ENABLED=false). Synchronous fixture path.    │
│ • Telemetry: Pre-seeded synthetic incident scenarios and fixtures.             │
│ • Role Gate: Public visitors assigned Viewer role (read-only demo).             │
│ • Cold-Start UX: Dedicated radar pulse screen during 45s Render spin-up.        │
└─────────────────────────────────────────────────────────────────────────────────┘
                                         │
┌─────────────────────────────────────────────────────────────────────────────────┐
│ PROFILE L: Complete Local Product (Docker Compose on Developer Machine)         │
│ • Target: Deep engineering inspection, fault injection, and automated testing.  │
│ • Worker Process: Active separate process claiming jobs via SKIP LOCKED.        │
│ • Telemetry: Live Prometheus, Loki, Tempo, and OpenTelemetry Collector.         │
│ • Role Gate: Full local developer access (Viewer, Responder, Admin).            │
│ • Microservices: Synthetic checkout and inventory target microservices.         │
└─────────────────────────────────────────────────────────────────────────────────┘
                                         │
┌─────────────────────────────────────────────────────────────────────────────────┐
│ PROFILE E: Optional Time-Boxed EC2 Proof Stack                                  │
│ • Target: Verifying cloud telemetry walkthrough on owner-provisioned AWS instance│
│ • Budget Guardrail: Owner-controlled, automated alarms, immediate teardown.    │
└─────────────────────────────────────────────────────────────────────────────────┘
```

---

## Pros & Cons

### Pros
- Enables a permanent live public portfolio without credit card spend.
- Truthful engineering: Profile H explicitly labels itself as fixture-backed; Profile L proves full distributed capabilities.
- A single monorepo and unified contracts package serve all three profiles cleanly.

### Cons
- Requires profile-aware configuration switches in `ConfigModule` and `JobsModule`.

