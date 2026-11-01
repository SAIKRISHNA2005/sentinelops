/**
 * Allowlisted Incident Investigation Tools
 * Traceability: Spec §11.4, Task 3, Appendix O.2
 * Authors: Sai Krishnaa (Backend & Platform Lead)
 */

import { type AgentTool, type ToolExecutionContext, type ToolResult } from './tool.interface.ts';
import { redactString } from '../../../telemetry/src/index.ts';

export class GetIncidentContextTool implements AgentTool<{ incidentId: string }> {
  public readonly name = 'get_incident_context';
  public readonly description = 'Retrieves incident severity, status, affected service and time window.';
  public readonly readOnly = true;

  public validateInput(input: unknown): { incidentId: string } {
    if (!input || typeof input !== 'object' || !('incidentId' in input)) {
      throw new Error('Input must specify incidentId');
    }
    return { incidentId: String((input as { incidentId: unknown }).incidentId) };
  }

  public async execute(input: { incidentId: string }, context: ToolExecutionContext): Promise<ToolResult> {
    const start = Date.now();
    return {
      success: true,
      redactedInput: { incidentId: input.incidentId },
      durationMs: Date.now() - start,
      data: {
        incidentId: input.incidentId,
        incidentNumber: 'INC-0001',
        serviceName: 'checkout',
        environment: 'production',
        severity: 'critical',
        status: 'investigating',
        detectedAt: new Date(Date.now() - 15 * 60000).toISOString(),
      },
    };
  }
}

export class QueryServiceLogsTool implements AgentTool<{ serviceName: string; queryFilter?: string; limit?: number }> {
  public readonly name = 'query_service_logs';
  public readonly description = 'Queries allowlisted logs for a monitored service with bounded row limits (max 50).';
  public readonly readOnly = true;

  public validateInput(input: unknown): { serviceName: string; queryFilter?: string; limit?: number } {
    if (!input || typeof input !== 'object' || !('serviceName' in input)) {
      throw new Error('Input must specify serviceName');
    }
    const inp = input as { serviceName: unknown; queryFilter?: unknown; limit?: unknown };
    const limit = typeof inp.limit === 'number' ? Math.min(Math.max(1, inp.limit), 50) : 25;
    return {
      serviceName: String(inp.serviceName),
      queryFilter: inp.queryFilter ? String(inp.queryFilter).slice(0, 100) : undefined,
      limit,
    };
  }

  public async execute(
    input: { serviceName: string; queryFilter?: string; limit?: number },
    context: ToolExecutionContext
  ): Promise<ToolResult> {
    const start = Date.now();
    return {
      success: true,
      redactedInput: { serviceName: input.serviceName, queryFilter: input.queryFilter },
      durationMs: Date.now() - start,
      data: {
        service: input.serviceName,
        totalEntries: 2,
        entries: [
          {
            timestamp: new Date(Date.now() - 10 * 60000).toISOString(),
            level: 'error',
            message: redactString('Connection timeout pool exhausted: max 20 connections in pool reached'),
            signature: 'e8d1a29f3c1b',
          },
          {
            timestamp: new Date(Date.now() - 8 * 60000).toISOString(),
            level: 'error',
            message: redactString('HTTP 504 Gateway Timeout upstream database unresponsive'),
            signature: 'c4f2b1890e2a',
          },
        ],
      },
    };
  }
}

export class GetServiceMetricsTool implements AgentTool<{ serviceName: string; metric: string; window?: string }> {
  public readonly name = 'get_service_metrics';
  public readonly description = 'Queries allowlisted metrics (error_rate, latency_p95, request_rate) for a service.';
  public readonly readOnly = true;

  public validateInput(input: unknown): { serviceName: string; metric: string; window?: string } {
    if (!input || typeof input !== 'object' || !('serviceName' in input) || !('metric' in input)) {
      throw new Error('Input must specify serviceName and metric');
    }
    const inp = input as { serviceName: unknown; metric: unknown; window?: unknown };
    const allowedMetrics = ['error_rate', 'latency_p95', 'request_rate', 'dependency_failure_rate'];
    if (!allowedMetrics.includes(String(inp.metric))) {
      throw new Error(`Metric "${String(inp.metric)}" is not in allowlisted set [${allowedMetrics.join(', ')}]`);
    }
    return {
      serviceName: String(inp.serviceName),
      metric: String(inp.metric),
      window: String(inp.window || '15m'),
    };
  }

  public async execute(
    input: { serviceName: string; metric: string; window?: string },
    context: ToolExecutionContext
  ): Promise<ToolResult> {
    const start = Date.now();
    return {
      success: true,
      redactedInput: input,
      durationMs: Date.now() - start,
      data: {
        service: input.serviceName,
        metric: input.metric,
        window: input.window,
        currentValue: input.metric === 'error_rate' ? 0.145 : 1240,
        baselineValue: input.metric === 'error_rate' ? 0.002 : 110,
        anomalous: true,
      },
    };
  }
}

export class GetRecentDeploymentsTool implements AgentTool<{ serviceName: string }> {
  public readonly name = 'get_recent_deployments';
  public readonly description = 'Retrieves recent deployment changes and exact commit SHAs within correlation window.';
  public readonly readOnly = true;

  public validateInput(input: unknown): { serviceName: string } {
    if (!input || typeof input !== 'object' || !('serviceName' in input)) {
      throw new Error('Input must specify serviceName');
    }
    return { serviceName: String((input as { serviceName: unknown }).serviceName) };
  }

  public async execute(input: { serviceName: string }, context: ToolExecutionContext): Promise<ToolResult> {
    const start = Date.now();
    return {
      success: true,
      redactedInput: input,
      durationMs: Date.now() - start,
      data: {
        service: input.serviceName,
        deployments: [
          {
            id: 'dep-001',
            version: 'v1.4.2',
            commitSha: '5a3b1c8f42e9d7b6a1c3e5f7a9b2d4e6f8a0c2e4',
            deployedAt: new Date(Date.now() - 22 * 60000).toISOString(),
            status: 'completed',
            changedPaths: ['src/db/connection-pool.ts', 'src/checkout/service.ts'],
            correlationDisclaimer: 'Correlation only: Temporal proximity does NOT prove causal responsibility.',
          },
        ],
      },
    };
  }
}

export class GetDependencyHealthTool implements AgentTool<{ serviceName: string }> {
  public readonly name = 'get_dependency_health';
  public readonly description = 'Checks health and latency metrics of upstream/downstream service dependencies.';
  public readonly readOnly = true;

  public validateInput(input: unknown): { serviceName: string } {
    if (!input || typeof input !== 'object' || !('serviceName' in input)) {
      throw new Error('Input must specify serviceName');
    }
    return { serviceName: String((input as { serviceName: unknown }).serviceName) };
  }

  public async execute(input: { serviceName: string }, context: ToolExecutionContext): Promise<ToolResult> {
    const start = Date.now();
    return {
      success: true,
      redactedInput: input,
      durationMs: Date.now() - start,
      data: {
        service: input.serviceName,
        dependencies: [
          { name: 'inventory', status: 'degraded', latencyMs: 840, errorRate: 0.08 },
          { name: 'notifications', status: 'healthy', latencyMs: 45, errorRate: 0.0 },
        ],
      },
    };
  }
}

export class SearchRunbooksTool implements AgentTool<{ query: string }> {
  public readonly name = 'search_runbooks';
  public readonly description = 'Searches runbook catalog for standard operating procedures matching incident signals.';
  public readonly readOnly = true;

  public validateInput(input: unknown): { query: string } {
    if (!input || typeof input !== 'object' || !('query' in input)) {
      throw new Error('Input must specify query');
    }
    return { query: String((input as { query: unknown }).query).slice(0, 100) };
  }

  public async execute(input: { query: string }, context: ToolExecutionContext): Promise<ToolResult> {
    const start = Date.now();
    return {
      success: true,
      redactedInput: input,
      durationMs: Date.now() - start,
      data: {
        matches: [
          {
            runbookId: 'rb-checkout-rollback',
            title: 'Checkout Service Emergency Rollback SOP',
            slug: 'checkout-emergency-rollback',
            confidence: 0.92,
            recommendedCommand: 'revert deployment v1.4.2',
          },
        ],
      },
    };
  }
}

export class FindSimilarIncidentsTool implements AgentTool<{ serviceName: string; signature?: string }> {
  public readonly name = 'find_similar_incidents';
  public readonly description = 'Searches historical incidents sharing similar error signatures or service topologies.';
  public readonly readOnly = true;

  public validateInput(input: unknown): { serviceName: string; signature?: string } {
    if (!input || typeof input !== 'object' || !('serviceName' in input)) {
      throw new Error('Input must specify serviceName');
    }
    const inp = input as { serviceName: unknown; signature?: unknown };
    return {
      serviceName: String(inp.serviceName),
      signature: inp.signature ? String(inp.signature).slice(0, 16) : undefined,
    };
  }

  public async execute(
    input: { serviceName: string; signature?: string },
    context: ToolExecutionContext
  ): Promise<ToolResult> {
    const start = Date.now();
    return {
      success: true,
      redactedInput: input,
      durationMs: Date.now() - start,
      data: {
        similarIncidents: [
          {
            incidentNumber: 'INC-0000',
            title: 'Staging Database Connection Pool Saturation',
            resolvedAt: new Date(Date.now() - 7 * 86400000).toISOString(),
            resolutionSummary: 'Expanded pool size limit from 20 to 50 connections.',
          },
        ],
      },
    };
  }
}

export class CreateHypothesisTool implements AgentTool<{
  title: string;
  confidenceScore: number;
  reasoning: string;
  evidenceIds: string[];
}> {
  public readonly name = 'create_hypothesis';
  public readonly description = 'Constructs a structured hypothesis referencing validated evidence citations.';
  public readonly readOnly = false;

  public validateInput(input: unknown): {
    title: string;
    confidenceScore: number;
    reasoning: string;
    evidenceIds: string[];
  } {
    if (!input || typeof input !== 'object') {
      throw new Error('Input must be a valid hypothesis object');
    }
    const inp = input as {
      title?: unknown;
      confidenceScore?: unknown;
      reasoning?: unknown;
      evidenceIds?: unknown;
    };
    if (!inp.title || typeof inp.title !== 'string') throw new Error('title must be a non-empty string');
    if (typeof inp.confidenceScore !== 'number' || inp.confidenceScore < 0 || inp.confidenceScore > 1) {
      throw new Error('confidenceScore must be a number between 0.0 and 1.0');
    }
    if (!inp.reasoning || typeof inp.reasoning !== 'string') throw new Error('reasoning must be a non-empty string');
    if (!Array.isArray(inp.evidenceIds)) throw new Error('evidenceIds must be an array of evidence identifiers');

    return {
      title: inp.title,
      confidenceScore: inp.confidenceScore,
      reasoning: inp.reasoning,
      evidenceIds: inp.evidenceIds.map(String),
    };
  }

  public async execute(
    input: { title: string; confidenceScore: number; reasoning: string; evidenceIds: string[] },
    context: ToolExecutionContext
  ): Promise<ToolResult> {
    const start = Date.now();
    return {
      success: true,
      redactedInput: input,
      durationMs: Date.now() - start,
      data: {
        hypothesisId: 'hyp-' + Math.random().toString(36).slice(2, 10),
        status: 'candidate',
        title: input.title,
        confidenceScore: input.confidenceScore,
        evidenceIds: input.evidenceIds,
      },
    };
  }
}

export class ProposeRemediationTool implements AgentTool<{
  actionType: string;
  targetService: string;
  parameters: Record<string, unknown>;
  rollbackPlan: string;
}> {
  public readonly name = 'propose_remediation';
  public readonly description = 'Proposes a simulated remediation action with rollback steps. Live execution is impossible from this tool.';
  public readonly readOnly = false;

  public validateInput(input: unknown): {
    actionType: string;
    targetService: string;
    parameters: Record<string, unknown>;
    rollbackPlan: string;
  } {
    if (!input || typeof input !== 'object') throw new Error('Input must be an object');
    const inp = input as {
      actionType?: unknown;
      targetService?: unknown;
      parameters?: unknown;
      rollbackPlan?: unknown;
    };
    if (!inp.actionType || typeof inp.actionType !== 'string') throw new Error('actionType is required');
    if (!inp.targetService || typeof inp.targetService !== 'string') throw new Error('targetService is required');
    if (!inp.rollbackPlan || typeof inp.rollbackPlan !== 'string') throw new Error('rollbackPlan is required');

    return {
      actionType: inp.actionType,
      targetService: inp.targetService,
      parameters: (inp.parameters as Record<string, unknown>) || {},
      rollbackPlan: inp.rollbackPlan,
    };
  }

  public async execute(
    input: { actionType: string; targetService: string; parameters: Record<string, unknown>; rollbackPlan: string },
    context: ToolExecutionContext
  ): Promise<ToolResult> {
    const start = Date.now();
    return {
      success: true,
      redactedInput: input,
      durationMs: Date.now() - start,
      data: {
        proposalId: 'prop-' + Math.random().toString(36).slice(2, 10),
        status: 'pending_approval',
        simulationNotice: 'Simulated proposal created. Automated actions on live infrastructure are prohibited.',
        actionType: input.actionType,
        targetService: input.targetService,
        rollbackPlan: input.rollbackPlan,
        requiresHumanApproval: true,
      },
    };
  }
}

