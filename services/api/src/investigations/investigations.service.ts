/**
 * AI Investigation Domain Service
 * Traceability: Spec §11.5, §11.6, Task 3, Task 6
 * Authors: Sai Krishnaa (Backend & Platform Lead)
 */

import {
  InvestigationGraph,
  LlmProviderRouter,
  OpenRouterProvider,
  MockProvider,
  ToolRegistry,
  AgentIdentityService,
} from '../../../../packages/agent-runtime/src/index.ts';
import type {
  InvestigationReport,
  InvestigationEvent,
  EvidencePackage,
} from '../contracts.ts';

export interface StoredInvestigation {
  id: string;
  incidentId: string;
  incidentNumber: string;
  serviceName: string;
  status: 'queued' | 'running' | 'completed' | 'failed' | 'cancelled';
  aiStatus: 'ready' | 'analyzing' | 'degraded' | 'unavailable';
  report?: InvestigationReport;
  events: InvestigationEvent[];
  startedAt: string;
  completedAt?: string;
}

export class InvestigationsService {
  private readonly graph: InvestigationGraph;
  private readonly toolRegistry: ToolRegistry;
  private readonly identityService: AgentIdentityService;
  private readonly router: LlmProviderRouter;
  private readonly store = new Map<string, StoredInvestigation>();

  constructor(router?: LlmProviderRouter) {
    this.toolRegistry = new ToolRegistry();
    this.identityService = new AgentIdentityService();

    if (router) {
      this.router = router;
    } else {
      const openRouter = new OpenRouterProvider();
      const mockProvider = new MockProvider('success');
      this.router = new LlmProviderRouter({
        providers: [openRouter, mockProvider],
      });
    }

    this.graph = new InvestigationGraph(this.router, this.toolRegistry);
  }

  public getRouter(): LlmProviderRouter {
    return this.router;
  }

  public getToolRegistry(): ToolRegistry {
    return this.toolRegistry;
  }

  public getIdentityService(): AgentIdentityService {
    return this.identityService;
  }

  public async launchInvestigation(
    incidentId: string,
    evidencePackage?: EvidencePackage,
    userRole: string = 'responder'
  ): Promise<StoredInvestigation> {
    const investigationId = '00000000-0000-4000-b000-' + Math.random().toString(16).slice(2, 14).padStart(12, '0');
    const incidentNumber = evidencePackage?.incidentNumber || 'INC-0001';
    const serviceName = evidencePackage?.serviceName || 'checkout';

    const stored: StoredInvestigation = {
      id: investigationId,
      incidentId,
      incidentNumber,
      serviceName,
      status: 'running',
      aiStatus: 'analyzing',
      events: [],
      startedAt: new Date().toISOString(),
    };
    this.store.set(investigationId, stored);

    const { state, report } = await this.graph.run({
      investigationId,
      incidentId,
      incidentNumber,
      serviceName,
      environment: 'production',
      evidencePackage,
      userRole,
    });

    stored.status = state.status;
    stored.aiStatus = state.aiStatus;
    stored.report = report;
    stored.events = state.events;
    stored.completedAt = new Date().toISOString();

    return stored;
  }

  public getInvestigation(id: string): StoredInvestigation | undefined {
    return this.store.get(id);
  }

  public listInvestigations(): StoredInvestigation[] {
    return Array.from(this.store.values());
  }
}

