/**
 * Agent Tool Interface & Execution Context
 * Traceability: Spec §11.4, Appendix O.2
 * Authors: Sai Krishnaa (Backend & Platform Lead)
 */

export interface ToolExecutionContext {
  incidentId: string;
  agentIdentityId?: string;
  userRole: string; // 'viewer' | 'responder' | 'admin'
  correlationId: string;
}

export interface ToolResult<T = unknown> {
  success: boolean;
  data?: T;
  error?: string;
  redactedInput: Record<string, unknown>;
  durationMs: number;
  evidenceGenerated?: string[]; // Evidence IDs created by this tool call
}

export interface AgentTool<TInput = Record<string, unknown>, TOutput = unknown> {
  readonly name: string;
  readonly description: string;
  readonly readOnly: boolean;
  validateInput(input: unknown): TInput;
  execute(input: TInput, context: ToolExecutionContext): Promise<ToolResult<TOutput>>;
}

