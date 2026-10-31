# ADR-007: Read-Only Model Context Protocol (MCP) Boundary

> **Status:** Accepted  
> **Date:** 2026-10-31  
> **Authors:** Sai Krishnaa (Backend & Platform Lead), Shylesh Kumar (Frontend & Product Lead)  
> **Traceability:** Spec §15, Appendix O.2, §25, Appendix Q.3  

---

## 1. Context & Problem Statement

The Model Context Protocol (MCP) has emerged as an open standard for connecting AI clients and development tools to contextual datasets, resources, and tool execution boundaries. As SentinelOps integrates external agent runtimes and IDE assistants, enabling an MCP interface offers developer convenience.

However, exposing SentinelOps through an open agent protocol introduces critical security and stability risks:
1. **Unbounded Agent Mutations:** External AI models might attempt mutating actions (such as deploying rollbacks, restarting microservices, modifying incident statuses, or executing commands) without human-in-the-loop governance.
2. **Exfiltration of Unredacted Credentials:** Direct query interfaces might leak unredacted JWT tokens, database connection strings, or cloud provider keys.
3. **Remote Attack Surface:** Enabling remote network transports (such as SSE over public HTTP) would expose internal observability APIs to unauthenticated callers.
4. **Protocol Drift & Spec Volatility:** MCP tool definitions must adhere to the authoritative `@sentinelops/contracts` Zod validation schemas rather than maintaining redundant, out-of-sync definitions.

---

## 2. Decision

We establish the following immutable architectural rules for the Model Context Protocol boundary:

1. **Default Disabled (`MCP_ENABLED=false`):**  
   The MCP adapter is strictly disabled by default. No background server process or listener runs unless an operator explicitly starts the local adapter with `MCP_ENABLED=true`.
2. **Strictly Read-Only Access:**  
   The MCP adapter exposes strictly read-only query capabilities:
   - `get_incident`: Fetch incident status, severity, and timeline.
   - `get_service`: Fetch service topology and criticality tier.
   - `get_evidence`: Fetch correlated metric series, error logs, and stack traces.
   - `query_metrics_bounded`: Query bounded telemetry metric windows.
   - `query_logs_bounded`: Query bounded log streams with hard limit caps.  
   Any mutating tool (`execute_remediation`, `apply_rollback`, `restart_service`, `update_incident_status`, `approve_remediation`) is rejected with an explicit error.
3. **Local Process Transport Only (`stdio`):**  
   The adapter binds exclusively to standard input/output (`stdio`) for local process communication. Remote HTTP/SSE network endpoints (`MCP_REMOTE_ENABLED=false`) are permanently disabled by contract.
4. **Zero Duplicate Schemas:**  
   All MCP tool arguments and return structures reuse the existing Zod schemas in `@sentinelops/contracts` and execute through the authoritative `ToolRegistry` and `AgentIdentityService`.
5. **Durable Task Mapping:**  
   Long-running MCP tasks map synchronously to PostgreSQL `background_jobs` and investigation records, guaranteeing persistent traceability in the database audit log.
6. **Zero Secrets & Automated Redaction:**  
   All telemetry outputs returned through MCP tools pass through the `AgentRedactor` pipeline, ensuring JWTs, credentials, and connection strings are masked.

---

## 3. Consequences

### Positive
- Allows secure integration with local AI agent runtimes and IDE tools without increasing the remote network attack surface.
- Guarantees that external agents cannot execute destructive cluster mutations or bypass human approval gates.
- Reuses tested `ToolRegistry` schemas, preventing validation drift.

### Negative
- Operators cannot execute remediation actions remotely through MCP; all remediation approvals must occur via the web console or authenticated REST API.
- Remote multi-tenant MCP access is disallowed; each engineer must run the local stdio bridge.

