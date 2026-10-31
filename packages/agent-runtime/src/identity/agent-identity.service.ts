/**
 * Agent Identity & Capability Model
 * Traceability: Spec Appendix O.3, Task 4
 * Authors: Sai Krishnaa (Backend & Platform Lead)
 */

import type { AgentIdentity, AgentCapability, AgentRun, AgentRunStep } from '@sentinelops/contracts';

export class AgentIdentityService {
  private readonly identities = new Map<string, AgentIdentity>();
  private readonly capabilities = new Map<string, AgentCapability[]>(); // agentIdentityId -> capabilities
  private readonly runs = new Map<string, AgentRun>();
  private readonly runSteps: AgentRunStep[] = [];

  constructor() {
    this.seedDefaultAgent();
  }

  private seedDefaultAgent(): void {
    const defaultAgent: AgentIdentity = {
      id: '00000000-0000-4000-a000-000000000001',
      name: 'sentinel-investigator',
      description: 'Autonomous reliability incident investigation & root-cause analysis agent',
      status: 'active',
      metadata: { version: '1.0.0', author: 'SentinelOps Core Team' },
      createdAt: new Date().toISOString(),
    };

    this.identities.set(defaultAgent.name, defaultAgent);
    this.identities.set(defaultAgent.id, defaultAgent);

    const defaultCapabilities: AgentCapability[] = [
      {
        id: 'cap-001',
        agentIdentityId: defaultAgent.id,
        toolName: 'get_incident_context',
        scopeJson: {},
        maxCalls: 10,
        createdAt: new Date().toISOString(),
      },
      {
        id: 'cap-002',
        agentIdentityId: defaultAgent.id,
        toolName: 'query_service_logs',
        scopeJson: {},
        maxCalls: 20,
        createdAt: new Date().toISOString(),
      },
      {
        id: 'cap-003',
        agentIdentityId: defaultAgent.id,
        toolName: 'get_service_metrics',
        scopeJson: {},
        maxCalls: 20,
        createdAt: new Date().toISOString(),
      },
      {
        id: 'cap-004',
        agentIdentityId: defaultAgent.id,
        toolName: 'get_recent_deployments',
        scopeJson: {},
        maxCalls: 10,
        createdAt: new Date().toISOString(),
      },
      {
        id: 'cap-005',
        agentIdentityId: defaultAgent.id,
        toolName: 'get_dependency_health',
        scopeJson: {},
        maxCalls: 10,
        createdAt: new Date().toISOString(),
      },
      {
        id: 'cap-006',
        agentIdentityId: defaultAgent.id,
        toolName: 'create_hypothesis',
        scopeJson: {},
        maxCalls: 10,
        createdAt: new Date().toISOString(),
      },
      {
        id: 'cap-007',
        agentIdentityId: defaultAgent.id,
        toolName: 'propose_remediation',
        scopeJson: {},
        maxCalls: 5,
        createdAt: new Date().toISOString(),
      },
    ];

    this.capabilities.set(defaultAgent.id, defaultCapabilities);
  }

  public getIdentity(nameOrId: string): AgentIdentity | undefined {
    return this.identities.get(nameOrId);
  }

  public revokeIdentity(nameOrId: string): boolean {
    const identity = this.identities.get(nameOrId);
    if (!identity) return false;
    identity.status = 'revoked';
    identity.revokedAt = new Date().toISOString();
    return true;
  }

  /**
   * Verifies if an agent identity is active and has authorization for a specific tool.
   */
  public authorizeAgentTool(agentNameOrId: string, toolName: string): boolean {
    const identity = this.getIdentity(agentNameOrId);
    if (!identity || identity.status === 'revoked') {
      return false;
    }

    const caps = this.capabilities.get(identity.id) || [];
    const capability = caps.find((c) => c.toolName === toolName);
    if (!capability) {
      return false;
    }

    // Check expiration if present
    if (capability.expiresAt && new Date(capability.expiresAt).getTime() < Date.now()) {
      return false;
    }

    return true;
  }

  /**
   * Enforces Anti-Self-Approval Invariant:
   * AI Agent identities cannot approve their own remediation proposals under any circumstances.
   */
  public canApproveRemediation(approverIdentity: { isAgent: boolean; role: string }): boolean {
    if (approverIdentity.isAgent) {
      return false; // Strictly forbidden
    }
    return approverIdentity.role === 'admin' || approverIdentity.role === 'responder';
  }

  public createRun(agentIdentityId: string, incidentId: string, correlationId: string): AgentRun {
    const run: AgentRun = {
      id: 'run-' + Math.random().toString(36).slice(2, 10),
      agentIdentityId,
      incidentId,
      status: 'running',
      startedAt: new Date().toISOString(),
      correlationId,
      policyVersion: '1.0.0',
    };
    this.runs.set(run.id, run);
    return run;
  }

  public recordStep(step: Omit<AgentRunStep, 'id' | 'createdAt'>): AgentRunStep {
    const fullStep: AgentRunStep = {
      id: 'step-' + Math.random().toString(36).slice(2, 10),
      createdAt: new Date().toISOString(),
      ...step,
    };
    this.runSteps.push(fullStep);
    return fullStep;
  }

  public getRunSteps(runId: string): AgentRunStep[] {
    return this.runSteps.filter((s) => s.agentRunId === runId).sort((a, b) => a.sequence - b.sequence);
  }
}

