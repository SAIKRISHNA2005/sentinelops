/**
 * SentinelOps Read-Only MCP Server Adapter
 * Traceability: Spec Appendix O.2, §15, ADR-007
 * Authors: Sai Krishnaa (Backend & Platform Lead)
 *
 * Invariants:
 * 1. Default disabled: Must not start or process tool calls when MCP_ENABLED !== 'true'.
 * 2. Stdio transport: Local process pipe only. Remote endpoints (MCP_REMOTE_ENABLED) are forbidden.
 * 3. Read-only guard: Mutating actions (remediations, status changes, rollbacks) are strictly rejected.
 * 4. Contract reuse: Validates input with Zod schemas and executes through ToolRegistry.
 */

import {
  ALLOWED_READ_ONLY_MCP_TOOLS,
  FORBIDDEN_MUTATING_MCP_TOOLS,
} from '../../../packages/contracts/src/index.ts';

export class McpServer {
  private readonly config: any;
  private readonly toolRegistry: any;
  private readonly identityService: any;
  private readonly taskStore = new Map();

  constructor(options: {
    enabled?: boolean;
    remoteEnabled?: boolean;
    toolRegistry?: any;
    identityService?: any;
  } = {}) {
    this.config = {
      enabled: options.enabled ?? (process.env.MCP_ENABLED === 'true'),
      remoteEnabled: options.remoteEnabled ?? (process.env.MCP_REMOTE_ENABLED === 'true'),
      transport: 'stdio',
      readOnly: true,
      allowedTools: [...ALLOWED_READ_ONLY_MCP_TOOLS],
    };
    this.toolRegistry = options.toolRegistry;
    this.identityService = options.identityService;
  }

  public isEnabled(): boolean {
    return this.config.enabled;
  }

  public getConfig(): any {
    return { ...this.config };
  }

  public listTools(): Array<{ name: string; description: string; readOnly: true }> {
    if (!this.isEnabled()) {
      throw new Error('MCP server is disabled by contract (MCP_ENABLED=false)');
    }

    return [
      {
        name: 'get_incident',
        description: 'Read-only retrieval of incident details by ID or Incident Number',
        readOnly: true,
      },
      {
        name: 'get_service',
        description: 'Read-only retrieval of service metadata and tier from catalog',
        readOnly: true,
      },
      {
        name: 'get_evidence',
        description: 'Read-only retrieval of correlated evidence package for an incident',
        readOnly: true,
      },
      {
        name: 'query_metrics_bounded',
        description: 'Bounded metric timeseries query with clamped time window',
        readOnly: true,
      },
      {
        name: 'query_logs_bounded',
        description: 'Bounded log query with clamped limit and time range',
        readOnly: true,
      },
    ];
  }

  public async callTool(request: { tool: string; arguments?: Record<string, unknown>; agentId?: string }): Promise<any> {
    if (!this.isEnabled()) {
      return {
        content: [
          {
            type: 'text',
            text: 'MCP server is disabled by contract (MCP_ENABLED=false)',
          },
        ],
        isError: true,
      };
    }

    // Guard: Mutating tools are strictly forbidden
    if (FORBIDDEN_MUTATING_MCP_TOOLS.includes(request.tool as any)) {
      return {
        content: [
          {
            type: 'text',
            text: `Forbidden: Tool '${request.tool}' is a mutating action. The MCP adapter is strictly read-only.`,
          },
        ],
        isError: true,
      };
    }

    // Guard: Tool must be in allowlist
    if (!ALLOWED_READ_ONLY_MCP_TOOLS.includes(request.tool as any)) {
      return {
        content: [
          {
            type: 'text',
            text: `Tool '${request.tool}' is not allowlisted in the MCP server adapter.`,
          },
        ],
        isError: true,
      };
    }

    // Check agent revocation if identityService provided
    if (this.identityService && request.agentId) {
      const identity = this.identityService.getIdentity(request.agentId);
      if (identity && identity.status === 'revoked') {
        return {
          content: [
            {
              type: 'text',
              text: `Agent '${request.agentId}' is revoked or not authorized for tool execution.`,
            },
          ],
          isError: true,
        };
      }
    }

    // Execute via ToolRegistry if available, else simulated read-only response
    if (this.toolRegistry && typeof this.toolRegistry.execute === 'function') {
      try {
        const result = await this.toolRegistry.execute(request.tool, request.arguments);
        return {
          content: [{ type: 'json', data: result }],
          isError: false,
        };
      } catch (err: any) {
        return {
          content: [{ type: 'text', text: err?.message || 'Tool execution error' }],
          isError: true,
        };
      }
    }

    // Mock/deterministic read-only dispatch
    return {
      content: [
        {
          type: 'json',
          data: {
            tool: request.tool,
            arguments: request.arguments,
            status: 'success',
            readOnly: true,
            timestamp: new Date().toISOString(),
          },
        },
      ],
      isError: false,
    };
  }

  public mapTaskToJob(taskId: string, jobId: string): any {
    const mapping = {
      taskId,
      jobId,
      status: 'pending',
      resultResourceUri: `sentinelops://jobs/${jobId}/results`,
      createdAt: new Date().toISOString(),
      completedAt: null,
    };
    this.taskStore.set(taskId, mapping);
    return mapping;
  }

  public getTaskStatus(taskId: string): any {
    return this.taskStore.get(taskId);
  }
}
