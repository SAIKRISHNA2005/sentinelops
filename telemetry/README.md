# SentinelOps Telemetry Stack

> **Architecture:** OpenTelemetry Collector, Loki (Logs), Prometheus (Metrics), Tempo (Traces)  
> **Status:** Profile L (Local Docker Compose) / Profile H (Hosted Public Demo Fallbacks)  
> **Traceability:** Spec §14, §15, Appendix E, Appendix Q.1  

---

## 1. Overview & Pipeline Topology

The SentinelOps telemetry stack ingests, redacts, correlates, and aggregates distributed observability data across microservices.

```
                    ┌────────────────────────┐
                    │ Synthetic Microservices │
                    │ (Checkout, Inventory)  │
                    └───────────┬────────────┘
                                │ OTLP (gRPC / HTTP)
                                ▼
                    ┌────────────────────────┐
                    │ OpenTelemetry Collector │
                    │ (Ports: 4317 / 4318)   │
                    └───────┬───┬───┬────────┘
             Logs           │   │   │ Traces
     ┌──────────────────────┘   │   └──────────────────────┐
     ▼                          ▼ Metrics                  ▼
┌─────────┐              ┌────────────┐             ┌─────────┐
│  Loki   │              │ Prometheus │             │  Tempo  │
│ (:3100) │              │  (:9090)   │             │ (:3200) │
└─────────┘              └────────────┘             └─────────┘
```

---

## 2. Port Allocation & Protocols

| Component | Protocol / Port | Purpose | Profile |
|---|---|---|---|
| **OTel Collector** | `4317` (gRPC) / `4318` (HTTP) | OTLP telemetry receiver | Profile L |
| **OTel Metrics** | `8889` (HTTP) | Prometheus metrics export endpoint | Profile L |
| **Loki** | `3100` (HTTP) | Structured log indexing & LogQL queries | Profile L |
| **Prometheus** | `9090` (HTTP) | Time-series metric scraping & PromQL queries | Profile L |
| **Tempo** | `3200` (HTTP) / `4317` (gRPC) | Distributed trace storage & TraceQL | Profile L |
| **NestJS API Ingestion** | `3001` (`/api/v1/telemetry/*`) | Application telemetry gateway & redactor | Profiles H, L, E |

---

## 3. Profile Boundaries (H vs L)

- **Profile H (Hosted Portfolio):** External telemetry backends are strictly private. The frontend console relies on deterministic synthetic scenario fixtures (`CANONICAL_DEMO_SCENARIOS`) with truthful `[SYNTHETIC SCENARIO]` and `[SYNTHETIC SIGNAL]` badges.
- **Profile L (Complete Local Product):** Docker Compose deploys the complete local OTel, Loki, Prometheus, and Tempo stack for end-to-end telemetry verification.

