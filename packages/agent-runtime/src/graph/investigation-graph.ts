/**
 * Bounded LangGraph Investigation Engine & Deterministic Fallback
 * Traceability: Spec §11.5, §11.6, Task 6, Task 7, Appendix O.5
 * Authors: Sai Krishnaa (Backend & Platform Lead)
 */

import type {
  EvidencePackage,
  Hypothesis,
  InvestigationEvent,
  InvestigationEventType,
  InvestigationReport,
  InvestigationResultStatus,
} from '../../../contracts/src/index.ts';
import { evaluateDeterministicDiagnostics } from '../../../core/src/index.ts';
import type { InvestigationGraphState } from './investigation-state.ts';
import { type LlmProviderRouter } from '../providers/provider-router.ts';
import { type ToolRegistry } from '../tools/tool-registry.ts';
import { AgentRedactor } from '../redaction/agent-redactor.ts';

export interface RunInvestigationOptions {
  investigationId: string;
  incidentId: string;
  incidentNumber: string;
  serviceName: string;
  environment: string;
  evidencePackage?: EvidencePackage;
  userRole?: string;
}

export class InvestigationGraph {
  public static readonly MAX_TOOL_CALLS = 8;
  public static readonly MAX_DURATION_MS = 120000;

  private readonly providerRouter: LlmProviderRouter;
  private readonly toolRegistry: ToolRegistry;

  constructor(providerRouter: LlmProviderRouter, toolRegistry: ToolRegistry) {
    this.providerRouter = providerRouter;
    this.toolRegistry = toolRegistry;
  }

  public async run(options: RunInvestigationOptions): Promise<{
    state: InvestigationGraphState;
    report: InvestigationReport;
  }> {
    const startTime = Date.now();
    const validEvidenceIds = new Set<string>();

    if (options.evidencePackage) {
      for (const item of options.evidencePackage.items) {
        validEvidenceIds.add(item.id);
        if (item.signature) validEvidenceIds.add(item.signature);
      }
    }

    const state: InvestigationGraphState = {
      investigationId: options.investigationId,
      incidentId: options.incidentId,
      incidentNumber: options.incidentNumber,
      serviceName: options.serviceName,
      environment: options.environment,
      evidencePackage: options.evidencePackage,
      validEvidenceIds,
      toolCallsCount: 0,
      maxToolCalls: InvestigationGraph.MAX_TOOL_CALLS,
      toolHistory: [],
      candidateHypotheses: [],
      citedEvidenceIds: new Set<string>(),
      unsupportedEvidenceIds: [],
      status: 'running',
      resultStatus: 'complete',
      aiStatus: 'analyzing',
      providerUsed: 'none',
      modelUsed: 'deterministic-rules-engine',
      summary: '',
      recommendedActions: [],
      limitations: [],
      events: [],
      eventSequence: 0,
      startTime,
      durationMs: 0,
    };

    this.recordEvent(state, 'run.started', {
      investigationId: state.investigationId,
      incidentNumber: state.incidentNumber,
      timestamp: new Date().toISOString(),
    });

    // 1. Evaluate External Data & Provider Preconditions
    const externalPermitted = AgentRedactor.isExternalDataPermitted();
    const hasAvailableProvider = this.providerRouter.getProviders().some((p) => p.isAvailable());

    if (!externalPermitted || !hasAvailableProvider) {
      // Direct Deterministic Fallback Node
      this.recordEvent(state, 'run.status', {
        step: 'deterministic_fallback',
        reason: !externalPermitted ? 'LLM_EXTERNAL_DATA_ENABLED is false' : 'No AI provider available',
      });
      return this.executeDeterministicFallback(state);
    }

    // 2. AI Model Investigation Turn
    try {
      await this.executeModelTurn(state, options.userRole || 'responder');
      state.status = 'completed';
      state.aiStatus = 'ready';
    } catch (err: unknown) {
      // Fallback on AI Failure / Timeout / RateLimit
      state.limitations.push(`AI Provider turn encountered failure: ${(err as Error).message}`);
      return this.executeDeterministicFallback(state);
    }

    state.durationMs = Date.now() - startTime;
    this.recordEvent(state, 'run.completed', {
      investigationId: state.investigationId,
      durationMs: state.durationMs,
      resultStatus: state.resultStatus,
    });

    const report = this.buildReport(state);
    return { state, report };
  }

  private async executeModelTurn(state: InvestigationGraphState, userRole: string): Promise<void> {
    const evidenceItems = state.evidencePackage?.items || [];
    const sanitizedSnippets = evidenceItems.map((item) =>
      AgentRedactor.prepareUntrustedText(item.summary, item.source, item.timestamp)
    );

    const systemPrompt = `You are SentinelOps Autonomous Investigator.
Your task is to analyze correlated evidence items for incident ${state.incidentNumber} (${state.serviceName}).
INVARIANTS:
1. Every hypothesis MUST cite only existing, valid evidence IDs from the provided evidence set.
2. Confidence score is a relative ranking score between 0.00 and 1.00, NOT a calibrated statistical probability.
3. If signals are ambiguous or insufficient, output status "inconclusive".
4. Never suggest executing destructive live shell or SQL commands.`;

    const userPrompt = `Correlated Evidence for ${state.serviceName}:\n${sanitizedSnippets.join('\n\n')}\n
Valid Evidence IDs: ${Array.from(state.validEvidenceIds).join(', ')}
Produce JSON with shape: { summary, status, hypotheses: [{ title, confidenceScore, confidenceLabel, reasoning, evidenceIds, counterEvidenceIds, nextChecks, suspectedTrigger, recommendedAction }] }`;

    const completion = await this.providerRouter.complete({
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: userPrompt },
      ],
      responseFormat: 'json',
      temperature: 0.1,
    });

    state.providerUsed = completion.response.providerUsed;
    state.modelUsed = completion.response.modelUsed;

    const raw = completion.response.rawJson as {
      summary?: string;
      status?: InvestigationResultStatus;
      hypotheses?: Array<{
        title: string;
        confidenceScore: number;
        confidenceLabel?: 'high' | 'medium' | 'low';
        reasoning: string;
        evidenceIds?: string[];
        counterEvidenceIds?: string[];
        nextChecks?: string[];
        suspectedTrigger?: string;
        recommendedAction?: string;
      }>;
    };

    if (!raw || !raw.hypotheses) {
      throw new Error('Malformed or missing hypotheses JSON in model completion');
    }

    state.summary = raw.summary || `Automated analysis for ${state.incidentNumber}`;
    state.resultStatus = raw.status || 'complete';

    // Citation Grounding Validation: Validate every cited evidence ID
    for (const h of raw.hypotheses) {
      const cited = h.evidenceIds || [];
      const verifiedCitations: string[] = [];

      for (const id of cited) {
        if (state.validEvidenceIds.has(id)) {
          verifiedCitations.push(id);
          state.citedEvidenceIds.add(id);
        } else {
          // Hallucinated Evidence ID detected: Flag and strip
          state.unsupportedEvidenceIds.push(id);
        }
      }

      const score = typeof h.confidenceScore === 'number' ? Math.min(Math.max(0, h.confidenceScore), 1) : 0.5;
      const label = h.confidenceLabel || (score >= 0.75 ? 'high' : score >= 0.4 ? 'medium' : 'low');

      const hypothesis: Hypothesis = {
        id: 'hyp-' + Math.random().toString(36).slice(2, 10),
        investigationId: state.investigationId,
        title: h.title,
        confidenceScore: score,
        confidenceLabel: label,
        status: score >= 0.7 ? 'validated' : 'candidate',
        reasoning: h.reasoning,
        evidenceIds: verifiedCitations,
        counterEvidenceIds: h.counterEvidenceIds || [],
        nextChecks: h.nextChecks || [],
        suspectedTrigger: h.suspectedTrigger,
        recommendedAction: h.recommendedAction,
      };

      state.candidateHypotheses.push(hypothesis);
      this.recordEvent(state, 'hypothesis.updated', {
        hypothesisId: hypothesis.id,
        title: hypothesis.title,
        confidenceScore: hypothesis.confidenceScore,
      });
    }

    if (state.candidateHypotheses.length > 0) {
      state.primaryHypothesis = state.candidateHypotheses.sort(
        (a, b) => b.confidenceScore - a.confidenceScore
      )[0];
    }
  }

  private executeDeterministicFallback(state: InvestigationGraphState): {
    state: InvestigationGraphState;
    report: InvestigationReport;
  } {
    state.providerUsed = 'deterministic';
    state.modelUsed = 'deterministic-rules-engine';
    state.aiStatus = 'unavailable';

    const diagnostic = state.evidencePackage?.diagnosticFinding ||
      evaluateDeterministicDiagnostics(
        (state.evidencePackage?.items as any) || [],
        state.serviceName
      );

    const isInsufficient = diagnostic.scenario === 'insufficient_evidence';
    state.resultStatus = isInsufficient ? 'inconclusive' : 'complete';
    state.summary = diagnostic.summary;

    const fallbackEvidenceIds = (state.evidencePackage?.items || [])
      .slice(0, 3)
      .map((i) => i.id);

    for (const id of fallbackEvidenceIds) {
      state.citedEvidenceIds.add(id);
    }

    const fallbackHypothesis: Hypothesis = {
      id: 'hyp-det-' + Math.random().toString(36).slice(2, 10),
      investigationId: state.investigationId,
      title: diagnostic.title,
      confidenceScore: diagnostic.confidence,
      confidenceLabel: diagnostic.confidence >= 0.75 ? 'high' : diagnostic.confidence >= 0.4 ? 'medium' : 'low',
      status: isInsufficient ? 'candidate' : 'validated',
      reasoning: `${diagnostic.summary} Suspected cause: ${diagnostic.suspectedCause}`,
      evidenceIds: fallbackEvidenceIds,
      counterEvidenceIds: [],
      nextChecks: ['Review active telemetry traces', 'Verify upstream dependency SLOs'],
      suspectedTrigger: diagnostic.suspectedCause,
      recommendedAction: diagnostic.recommendedAction,
    };

    state.candidateHypotheses = [fallbackHypothesis];
    state.primaryHypothesis = fallbackHypothesis;
    state.recommendedActions = [diagnostic.recommendedAction];
    state.status = 'completed';
    state.durationMs = Date.now() - state.startTime;

    this.recordEvent(state, 'run.completed', {
      investigationId: state.investigationId,
      fallback: true,
      resultStatus: state.resultStatus,
    });

    const report = this.buildReport(state);
    return { state, report };
  }

  private buildReport(state: InvestigationGraphState): InvestigationReport {
    return {
      investigationId: state.investigationId,
      incidentId: state.incidentId,
      incidentNumber: state.incidentNumber,
      serviceName: state.serviceName,
      status: state.resultStatus,
      aiStatus: state.aiStatus,
      providerUsed: state.providerUsed,
      modelUsed: state.modelUsed,
      durationMs: state.durationMs,
      summary: state.summary,
      hypotheses: state.candidateHypotheses,
      primaryHypothesis: state.primaryHypothesis,
      citedEvidenceIds: Array.from(state.citedEvidenceIds),
      unsupportedEvidenceIds: state.unsupportedEvidenceIds,
      limitations: state.limitations,
      recommendedActions: state.recommendedActions.length > 0
        ? state.recommendedActions
        : state.primaryHypothesis?.recommendedAction
        ? [state.primaryHypothesis.recommendedAction]
        : ['Awaiting human operator triage'],
      generatedAt: new Date().toISOString(),
    };
  }

  private recordEvent(
    state: InvestigationGraphState,
    eventType: InvestigationEventType,
    payload: Record<string, unknown>
  ): void {
    state.eventSequence++;
    const event: InvestigationEvent = {
      id: 'evt-' + Math.random().toString(36).slice(2, 10),
      investigationId: state.investigationId,
      sequence: state.eventSequence,
      eventType,
      timestamp: new Date().toISOString(),
      payload,
    };
    state.events.push(event);
  }
}
