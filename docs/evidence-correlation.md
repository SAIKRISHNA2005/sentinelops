# SentinelOps — Evidence Correlation & Exact-SHA Source Lookup Engine

> **Document Version:** 1.0.0  
> **Traceability:** Spec §6 Feature 5, §14, §15, Appendix E.3, E.4, F.2, F.3, N.1  
> **Authors:** Sai Krishnaa (Backend & Infrastructure Lead)  
> **Status:** Production Ready  

---

## 1. Overview & Architectural Principles

The SentinelOps Evidence Correlation Engine provides deterministic, explainable multi-signal correlation across metrics, logs, deployments, and source code revisions during active incidents.

### Core Non-Negotiable Invariants
1. **Explainable Scoring (Appendix F.3):**  
   Every evidence item is assigned a composite correlation score derived from explicit mathematical weights summing strictly to 1.0:
   $$\text{Score} = 0.40 \times \text{TimeProximity} + 0.25 \times \text{ServiceRelationship} + 0.20 \times \text{Severity} + 0.15 \times \text{SignatureNovelty}$$
2. **Correlation vs. Causation Guardrail (Spec §14):**  
   Temporal proximity between a deployment and an incident is explicitly labeled as a **correlation signal only**. It is never asserted as proof of causation without secondary confirmation.
3. **No Fabricated Zeros (Appendix N.1):**  
   When telemetry providers (Prometheus, Loki, or GitHub) are unreachable, degraded, or unconfigured, the system returns typed `SourceUnavailable` responses rather than synthetic zeroes or crashing errors.
4. **No Arbitrary AI Queries (Appendix E.3, E.4):**  
   AI models and frontend callers cannot execute raw PromQL, LogQL, or SQL queries. All telemetry queries are restricted to allowlisted, parameterized templates with strictly bounded windows and string escaping.
5. **Read-Only Exact-SHA Code Inspection:**  
   Source code snippet retrieval requires an immutable, 40-character commit SHA, enforces path traversal protections, extracts a bounded line window (maximum 50 lines), and caps file size at 100 KB.

---

## 2. Multi-Signal Evidence Engine Architecture

```
                    ┌──────────────────────────────────────────────┐
                    │               Incoming Request               │
                    │  POST /api/v1/incidents/:id/evidence-preview │
                    │          (Responder / Admin Role)            │
                    └──────────────────────┬───────────────────────┘
                                           │
                                           ▼
                    ┌──────────────────────────────────────────────┐
                    │          EvidenceCorrelationService          │
                    └──────┬───────────────┬───────────────┬───────┘
                           │               │               │
       ┌───────────────────┴───┐   ┌───────┴──────┐   ┌────┴─────────────────┐
       ▼                       ▼   ▼              ▼   ▼                      ▼
┌──────────────┐       ┌──────────────┐    ┌──────────────┐      ┌─────────────────────────┐
│ MetricSeries │       │  Log Entries │    │ Deployments  │      │ GitHubSourceLookup      │
│  (PromQL)    │       │   (LogQL)    │    │  (Registry)  │      │ (Read-Only Exact-SHA)   │
└──────┬───────┘       └───────┬──────┘    └──────┬───────┘      └────────────┬────────────┘
       │                       │                  │                           │
       │                       ▼                  │                           │
       │           ┌──────────────────────┐       │                           │
       │           │ Error Normalization  │       │                           │
       │           │ & 12-Hex SHA-1 Group │       │                           │
       │           └───────────┬──────────┘       │                           │
       │                       │                  │                           │
       ▼                       ▼                  ▼                           ▼
┌──────────────────────────────────────────────────────────────────────────────────────────┐
│                           Explainable Correlation Scoring                                │
│          0.40 * timeProximity + 0.25 * serviceRelationship + 0.20 * severity + 0.15      │
└──────────────────────────────────────────┬───────────────────────────────────────────────┘
                                           │
                                           ▼
┌──────────────────────────────────────────────────────────────────────────────────────────┐
│                   Deterministic Rule-Based Diagnostics (5 Scenarios)                     │
│         SCN-01 (Deployment Spike), SCN-02 (Dependency), SCN-03 (DB Pool Exhaustion),     │
│                     SCN-04 (Transient Burst), SCN-05 (Insufficient)                      │
└──────────────────────────────────────────┬───────────────────────────────────────────────┘
                                           │
                                           ▼
┌──────────────────────────────────────────────────────────────────────────────────────────┐
│                                 EvidencePackage DTO                                      │
│           Typed, Ranked, Deduplicated Multi-Signal Package for Incident Timeline         │
└──────────────────────────────────────────────────────────────────────────────────────────┘
```

---

## 3. Component Details & Reference

### 3.1 Error Normalization & Signature Grouping (Appendix F.2)
To prevent alert fatigue and deduplicate thousands of repeating error messages, dynamic tokens are normalized into canonical placeholders:
- **UUIDs:** `550e8400-e29b-41d4-a716-446655440000` $\to$ `[UUID]`
- **Timestamps:** ISO 8601 and Epoch milliseconds $\to$ `[TIMESTAMP]`
- **IP Addresses:** IPv4 and IPv6 addresses with optional ports $\to$ `[IP]`
- **File Paths:** Absolute and relative system paths with line numbers $\to$ `[PATH]`
- **Quoted Strings:** Single/double quoted literals $\to$ `[STR]`
- **Hex Identifiers:** Memory addresses and hashes $\to$ `[HEX]`
- **Numbers:** Standalone integers and numbers with units (`3000ms`, `5000ms`, `42`) $\to$ `[NUM]`

The normalized message and error class are combined into a deterministic 12-hex SHA-1 hash:
$$\text{Signature} = \text{SHA1}(\text{errorType} \parallel \text{"|"} \parallel \text{normalizedMessage})[0\dots 11]$$

### 3.2 Allowlisted Telemetry Templates (Appendix E.3, E.4)
- **PromQL Metrics:** Restricted strictly to allowlisted types: `error_rate`, `latency_p95`, `request_rate`, `dependency_failure_rate`, `dependency_latency_p95`, and `queue_depth`.
- **LogQL Logs:** Strictly validated against alphanumeric service identifiers and environments. Filter strings are escaped and capped at 100 characters. Range is capped at 60 minutes, and maximum returned lines is capped at 500 rows.

### 3.3 Source Lookup Safety & Boundaries
- **Path Traversal Shield:** Blocks `..`, leading slashes, drive letters, and null-byte injection.
- **Size Bounds:** Capped at 100 KB maximum file size to prevent memory starvation.
- **Window Bounding:** Line slice extracted is `lineNumber \pm windowSize` (capped at 50 lines maximum).
- **Typed Degraded State:** Returns `status: 'unavailable'` with reasons (`missing_mapping`, `mismatched_commit`, `missing_file`, `frame_out_of_bounds`, etc.) whenever a lookup cannot be fulfilled.

---

## 4. API Endpoints

| Method | Endpoint | Access Role | Description |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/v1/incidents/:id/evidence-preview` | `responder`, `admin` | Correlates telemetry into an `EvidencePackage` |
| `GET` | `/api/v1/services/:id/metrics` | `viewer`+ | Returns bounded time-series metrics |
| `GET` | `/api/v1/services/:id/logs` | `viewer`+ | Returns bounded log entries with signatures |
| `GET` | `/api/v1/evidence/source-lookup` | `viewer`+ | Returns exact-SHA code snippet or `SourceUnavailable` |

