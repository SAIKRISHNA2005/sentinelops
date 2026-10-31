/**
 * Allowlisted Tool Registry with Authorization Guards
 * Traceability: Spec §11.4, Task 3, Appendix O.2
 * Authors: Sai Krishnaa (Backend & Platform Lead)
 */

import { type AgentTool, type ToolExecutionContext, type ToolResult } from './tool.interface.ts';
import {
  GetIncidentContextTool,
  QueryServiceLogsTool,
  GetServiceMetricsTool,
  GetRecentDeploymentsTool,
  GetDependencyHealthTool,
  SearchRunbooksTool,
  FindSimilarIncidentsTool,
  CreateHypothesisTool,
  ProposeRemediationTool,
} from './incident-tools.ts';

export interface ToolCallAuditRecord {
  toolName: string;
  incidentId: string;
  status: 'ok' | 'denied' | 'error';
  userRole: string;
  durationMs: number;
  timestamp: string;
}

export class ToolRegistry {
  private readonly tools = new Map<string, AgentTool>();
  public readonly auditLog: ToolCallAuditRecord[] = [];

  constructor() {
    this.registerStandardTools();
  }

  private registerStandardTools(): void {
    const defaultTools: AgentTool[] = [
      new GetIncidentContextTool(),
      new QueryServiceLogsTool(),
      new GetServiceMetricsTool(),
      new GetRecentDeploymentsTool(),
      new GetDependencyHealthTool(),
      new SearchRunbooksTool(),
      new FindSimilarIncidentsTool(),
      new CreateHypothesisTool(),
      new ProposeRemediationTool(),
    ];

    for (const tool of defaultTools) {
      this.tools.set(tool.name, tool);
    }
  }

  public registerTool(tool: AgentTool): void {
    this.tools.set(tool.name, tool);
  }

  public getTool(name: string): AgentTool | undefined {
    return this.tools.get(name);
  }

  public listTools(): readonly AgentTool[] {
    return Array.from(this.tools.values());
  }

  /**
   * Authorizes and executes a named tool with bounded validation.
   */
  public async executeTool(
    toolName: string,
    rawInput: unknown,
    context: ToolExecutionContext
  ): Promise<ToolResult> {
    const startTime = Date.now();

    // 1. Tool Allowlist Check
    const tool = this.tools.get(toolName);
    if (!tool) {
      this.recordAudit(toolName, context, 'denied', Date.now() - startTime);
      throw new Error(`[Security Violation] Unregistered tool "${toolName}" is rejected. Only allowlisted tools permitted.`);
    }

    // 2. RBAC Permission Check: Public Viewer cannot execute mutating tools
    if (!tool.readOnly && context.userRole === 'viewer') {
      this.recordAudit(toolName, context, 'denied', Date.now() - startTime);
      throw new Error(`[Authorization Denied] Role "viewer" is restricted from executing mutating tool "${toolName}".`);
    }

    // 3. Security Sanity Check: Reject raw SQL, shell commands, or URL injections
    const serialized = JSON.stringify(rawInput || {});
    if (
      /(\bSELECT\b|\bINSERT\b|\bUPDATE\b|\bDELETE\b|\bDROP\b|\bUNION\b).*(FROM|TABLE)/i.test(serialized) ||
      /(\brm\s+-rf|\bcurl\b|\bwget\b|\bsh\b|\bbash\b|\bpowershell\b)/i.test(serialized)
    ) {
      this.recordAudit(toolName, context, 'denied', Date.now() - startTime);
      throw new Error(`[Security Violation] Arbitrary SQL/shell payload detected and blocked in arguments for "${toolName}".`);
    }

    // 4. Validate Input via Tool's Typed Schema
    let validatedInput: unknown;
    try {
      validatedInput = tool.validateInput(rawInput);
    } catch (err: unknown) {
      this.recordAudit(toolName, context, 'error', Date.now() - startTime);
      return {
        success: false,
        error: `Input schema validation failed: ${(err as Error).message}`,
        redactedInput: {},
        durationMs: Date.now() - startTime,
      };
    }

    // 5. Execute Authorized Tool
    try {
      const result = await tool.execute(validatedInput, context);
      this.recordAudit(toolName, context, result.success ? 'ok' : 'error', Date.now() - startTime);
      return result;
    } catch (err: unknown) {
      this.recordAudit(toolName, context, 'error', Date.now() - startTime);
      return {
        success: false,
        error: (err as Error).message,
        redactedInput: {},
        durationMs: Date.now() - startTime,
      };
    }
  }

  private recordAudit(toolName: string, context: ToolExecutionContext, status: 'ok' | 'denied' | 'error', durationMs: number): void {
    this.auditLog.push({
      toolName,
      incidentId: context.incidentId,
      status,
      userRole: context.userRole,
      durationMs,
      timestamp: new Date().toISOString(),
    });
  }
}

