/**
 * Model Context Protocol (MCP) Boundary Contracts
 * Traceability: Spec Appendix O.2, §15, ADR-007
 * Authors: Sai Krishnaa (Backend & Platform Lead)
 *
 * Invariants:
 * 1. Default Disabled: MCP_ENABLED is false by contract.
 * 2. Read-Only Bound: Only allowlisted read-only query tools are exposed. Mutating actions are forbidden.
 * 3. Local Transport: Stdio-bound only; remote network endpoints (MCP_REMOTE_ENABLED) are disabled.
 */

export type McpTransportMode = 'stdio' | 'sse';

export type McpTaskStatus =
  | 'pending'
  | 'in_progress'
  | 'completed'
  | 'failed'
  | 'cancelled';

export interface McpToolDefinition {
  name: string;
  description: string;
  inputSchema: Record<string, unknown>;
  readOnly: true;
}

export interface McpToolCallRequest {
  tool: string;
  arguments?: Record<string, unknown>;
  agentId?: string;
}

export interface McpToolCallResponse {
  content: Array<{
    type: 'text' | 'json';
    text?: string;
    data?: unknown;
  }>;
  isError?: boolean;
}

export interface McpServerConfig {
  enabled: boolean;
  remoteEnabled: boolean;
  transport: McpTransportMode;
  readOnly: boolean;
  allowedTools: string[];
}

export interface McpTaskMapping {
  taskId: string;
  jobId: string;
  status: McpTaskStatus;
  resultResourceUri?: string;
  createdAt: string;
  completedAt: string | null;
}

export const ALLOWED_READ_ONLY_MCP_TOOLS = [
  'get_incident',
  'get_service',
  'get_evidence',
  'query_metrics_bounded',
  'query_logs_bounded',
] as const;

export const FORBIDDEN_MUTATING_MCP_TOOLS = [
  'execute_remediation',
  'apply_rollback',
  'scale_service',
  'restart_service',
  'update_incident_status',
  'approve_remediation',
] as const;
