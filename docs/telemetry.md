# SentinelOps Telemetry Architecture & Observability Standard

> **Status:** Authoritative  
> **Traceability:** Spec §14, §15, Appendix E, Appendix Q.1  
> **Authors:** Sai Krishnaa (Backend Lead) & Shylesh Kumar (Frontend Lead)  

---

## 1. System Observability Topology

SentinelOps instruments application microservices and infrastructure components using standard OpenTelemetry protocols, routing data through a unified OpenTelemetry Collector:

```mermaid
flowchart TD
    subgraph Microservices [Application Microservices]
        API["NestJS API (:3001)"]
        CHK["Checkout Service (:4001)"]
        INV["Inventory Service (:4002)"]
        NOTIF["Notifications Service (:4003)"]
    end

    subgraph OTel [OpenTelemetry Ingestion]
        COL["OTel Collector (:4317 / :4318)"]
    end

    subgraph Storage [Telemetry Datastores (Profile L)]
        LOKI["Grafana Loki (:3100)\nStructured Logs"]
        PROM["Prometheus (:9090)\nMetrics Scrape (:8889)"]
        TEMPO["Grafana Tempo (:3200)\nDistributed Traces"]
    end

    API -->|OTLP Traces & Logs| COL
    CHK -->|OTLP Traces & Logs| COL
    INV -->|OTLP Traces & Logs| COL
    NOTIF -->|OTLP Traces & Logs| COL

    COL -->|Log Streams| LOKI
    COL -->|Metrics Exporter| PROM
    COL -->|Trace Spans| TEMPO
```

---

## 2. Ingestion Protocols & Port Allocations

| Service | Internal Port | External Port | Protocol | Data Type |
|---|---|---|---|---|
| OTel Collector gRPC | `4317` | `127.0.0.1:4317` | OTLP/gRPC | Spans, Metrics, Logs |
| OTel Collector HTTP | `4318` | `127.0.0.1:4318` | OTLP/HTTP | Spans, Metrics, Logs |
| OTel Prometheus Exporter | `8889` | `127.0.0.1:8889` | HTTP | Prometheus Metrics scrape |
| Loki HTTP | `3100` | `127.0.0.1:3100` | HTTP | LogQL Push & Query |
| Prometheus HTTP | `9090` | `127.0.0.1:9090` | HTTP | PromQL Scrape & Query |
| Tempo HTTP | `3200` | `127.0.0.1:3200` | HTTP | TraceQL Query |

---

## 3. Data Retention & Cardinality Policies

### Storage Bounds & Retention Periods
- **Local Compose (Profile L):**
  - Loki: 24-hour retention (`retention_period: 24h`) to keep local volume usage well under 500 MB.
  - Prometheus: 24-hour retention (`--storage.tsdb.retention.time=24h`).
  - Tempo: 24-hour block retention (`block_retention: 24h`).
- **Hosted Portfolio (Profile H):**
  - Telemetry backends are simulated and read from deterministic pre-seeded fixtures to enforce the $0 spending ceiling.

### Label Cardinality Constraints
- Labels in Prometheus metrics and Loki streams must strictly avoid high-cardinality fields:
  - Allowed labels: `service`, `level`, `environment`, `status_code_class` (e.g., `2xx`, `5xx`).
  - Strictly prohibited in labels: `user_id`, `trace_id`, `span_id`, `request_id`, `ip_address`, `email`. High-cardinality metadata is stored exclusively in log message payloads or trace span attributes.

---

## 4. Allowlisted Query Templates

The LangGraph investigation engine and telemetry alert generator must execute only pre-defined, allowlisted query templates:

1. **Service P99 Latency:**
   ```promql
   histogram_quantile(0.99, sum(rate(http_request_duration_seconds_bucket{service="$service"}[5m])) by (le))
   ```
2. **5xx Error Rate Ratio:**
   ```promql
   sum(rate(http_requests_total{service="$service", status=~"5.."}[5m])) / sum(rate(http_requests_total{service="$service"}[5m]))
   ```
3. **Database Connection Saturation:**
   ```promql
   pg_stat_activity_count{datname="sentinelops"} / pg_settings_max_connections
   ```
4. **Log Error Spike:**
   ```logql
   sum(count_over_time({service="$service"} |= "error" [5m]))
   ```

---

## 5. Trace Context Propagation (Appendix Q.1)

All inter-service HTTP requests propagate standard W3C Trace Context headers:
- `traceparent`: `00-${traceId}-${spanId}-${traceFlags}`
- `tracestate`: vendor-specific metadata
- `x-correlation-id`: Request correlation ID persisted across log entries and audit records.

