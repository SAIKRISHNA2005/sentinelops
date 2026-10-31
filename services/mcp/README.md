# SentinelOps Model Context Protocol (MCP) Adapter

> **Traceability:** Spec Appendix O.2, §15, ADR-007  
> **Authors:** Sai Krishnaa (Backend & Platform Lead)  
> **Status:** Optional / Disabled by Default (`MCP_ENABLED=false`)

---

## 1. Architectural Purpose

The SentinelOps MCP adapter provides an optional read-only bridge conforming to the Model Context Protocol (MCP) standard, enabling external AI agent runtimes to query incident state, service topology, and telemetry evidence.

## 2. Invariants & Security Boundaries

1. **Disabled by Default:**  
   `MCP_ENABLED` defaults to `false`. The server refuses tool execution unless explicitly enabled by an operator.
2. **Strictly Read-Only:**  
   Only allowlisted read-only tools (`get_incident`, `get_service`, `get_evidence`, `query_metrics_bounded`, `query_logs_bounded`) can be called. Mutating operations (`execute_remediation`, `apply_rollback`, `restart_service`, `update_incident_status`) are strictly rejected.
3. **Transport Boundary:**  
   Bound strictly to local `stdio` process communication. Network/remote transports (`MCP_REMOTE_ENABLED=false`) are permanently disabled.
4. **Contract & Schema Re-use:**  
   Validates inputs using `@sentinelops/contracts` Zod schemas and executes queries through `ToolRegistry` and `AgentIdentityService`.
5. **Task Mapping:**  
   MCP tasks map synchronously to PostgreSQL `background_jobs` and investigation records, guaranteeing persistent auditability.

