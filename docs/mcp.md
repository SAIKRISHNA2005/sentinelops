# SentinelOps Model Context Protocol (MCP) Guide

> **Traceability:** Spec §15, Appendix O.2, ADR-007  
> **Authors:** Sai Krishnaa (Backend & Platform Lead), Shylesh Kumar (Frontend & Product Lead)  
> **Status:** Optional Read-Only Interface  

---

## 1. Overview & Protocol Standard

SentinelOps provides an optional Model Context Protocol (MCP) server adapter located at [`services/mcp`](file:///c:/Users/saikr/OneDrive/Desktop/sentinelops/services/mcp). It allows IDE extensions (Cursor, VS Code, Antigravity) and local agent orchestrators to query live incident state, microservice topology, and correlated observability evidence.

---

## 2. Invariants & Safety Controls

1. **Disabled by Default:**  
   The MCP adapter is strictly dormant unless started with environment variable:
   ```bash
   MCP_ENABLED=true
   ```
2. **Read-Only Bound:**  
   The adapter allows **zero mutating actions**. Any attempt to execute remediations, trigger rollbacks, or modify incident statuses through MCP is strictly blocked.
3. **Local Stdio Transport Only:**  
   Binds strictly to standard I/O (`stdio`). Network listeners (`MCP_REMOTE_ENABLED=false`) are disabled to prevent exposing internal telemetry endpoints over the public internet.
4. **Contract Re-use:**  
   All MCP tool definitions reuse `@sentinelops/contracts` Zod validation schemas and execute through `ToolRegistry` and `AgentIdentityService`.
5. **Sanitization:**  
   All tool output is scrubbed of credentials and secrets before being returned to the calling client.

---

## 3. Allowlisted Read-Only Tools

| Tool Name | Description | Read-Only | Input Parameters |
|---|---|---|---|
| `get_incident` | Fetch incident status, severity, and timeline | Yes | `incidentId` (UUID) or `incidentNumber` (`INC-\d{4}`) |
| `get_service` | Fetch service catalog metadata, tier, and repo mapping | Yes | `serviceSlug` (string) |
| `get_evidence` | Retrieve correlated evidence package for an incident | Yes | `incidentId` (UUID) |
| `query_metrics_bounded` | Fetch bounded timeseries metrics | Yes | `service`, `metricName`, `startIso`, `endIso`, `step` |
| `query_logs_bounded` | Fetch bounded log lines with limit caps | Yes | `service`, `query`, `startIso`, `endIso`, `limit` (max 100) |

Mutating tools (`execute_remediation`, `apply_rollback`, `restart_service`, `update_incident_status`, `approve_remediation`) are explicitly forbidden and rejected.

---

## 4. Enabling the MCP Adapter Safely

To run the MCP adapter locally for IDE integration:

```powershell
# Set environment flags
$env:MCP_ENABLED="true"
$env:MCP_REMOTE_ENABLED="false"

# Run local stdio server
pnpm --filter @sentinelops/mcp start
```

---

## 5. Limitations

- **Simulated & Read-Only:** External agents cannot approve or apply remediation plans via MCP. Operators must review and approve plans in the SentinelOps Web UI.
- **No Remote Network Exposure:** The server cannot be exposed across public hostnames. Multi-tenant remote agent hosting is disabled by architectural policy.

