/**
 * AI Investigation Engine & Agent Runtime Contracts
 * Traceability: Spec §6 Feature 6, §11, Appendix F.1, Appendix O.1–O.5, Appendix Q.3
 * Authors: Sai Krishnaa (Backend & Platform Lead), Shylesh Kumar (Frontend & Product Lead)
 */

export type InvestigationStatus = 'queued' | 'running' | 'completed' | 'failed' | 'cancelled';

export type InvestigationResultStatus = 'complete' | 'partial' | 'inconclusive';

export type HypothesisStatus = 'candidate' | 'validated' | 'refuted';

export type ConfidenceRankingLabel = 'high' | 'medium' | 'low';

export interface Hypothesis {
  id: string; // UUID v4
  investigationId: string; // UUID v4
  title: string;
  confidenceScore: number; // 0.00 to 1.00 (ranking score, NOT a calibrated probability)
  confidenceLabel: ConfidenceRankingLabel;
  status: HypothesisStatus;
  reasoning: string;
  evidenceIds: string[]; // Validated citations from stored evidence package
  counterEvidenceIds: string[];
  nextChecks: string[];
  suspectedTrigger?: string;
  recommendedAction?: string;
}

export interface InvestigationReport {
  investigationId: string; // UUID v4
  incidentId: string; // UUID v4
  incidentNumber: string; // INC-\d{4}
  serviceName: string;
  status: InvestigationResultStatus;
  aiStatus: 'ready' | 'analyzing' | 'degraded' | 'unavailable';
  providerUsed: string;
  modelUsed: string;
  durationMs: number;
  summary: string;
  hypotheses: Hypothesis[];
  primaryHypothesis?: Hypothesis;
  citedEvidenceIds: string[];
  unsupportedEvidenceIds?: string[];
  limitations: string[];
  recommendedActions: string[];
  generatedAt: string; // ISO-8601 UTC
}

export type InvestigationEventType =
  | 'run.started'
  | 'run.status'
  | 'run.progress'
  | 'tool_call.started'
  | 'tool_call.completed'
  | 'tool_call.denied'
  | 'evidence.added'
  | 'hypothesis.updated'
  | 'approval.required'
  | 'run.completed'
  | 'run.failed'
  | 'run.cancelled';

export interface InvestigationEvent {
  id: string; // UUID v4
  investigationId: string;
  sequence: number; // Monotonic per-run sequence
  eventType: InvestigationEventType;
  timestamp: string; // ISO-8601 UTC
  payload: Record<string, unknown>;
}

export interface ProviderConfigStatus {
  id: string;
  name: string;
  status: 'configured' | 'misconfigured' | 'disabled';
  healthy: boolean;
  modelId: string;
  lastSuccessAt?: string;
  failureCount: number;
  cooldownUntil?: string;
}

export interface AgentIdentity {
  id: string; // UUID v4
  name: string;
  description: string;
  status: 'active' | 'revoked';
  metadata: Record<string, unknown>;
  createdAt: string; // ISO-8601 UTC
  revokedAt?: string;
}

export interface AgentCapability {
  id: string; // UUID v4
  agentIdentityId: string;
  toolName: string;
  scopeJson: Record<string, unknown>;
  maxCalls: number;
  expiresAt?: string;
  createdAt: string;
}

export interface AgentRun {
  id: string; // UUID v4
  agentIdentityId: string;
  initiatedByUserId?: string;
  incidentId: string;
  status: 'running' | 'completed' | 'failed' | 'cancelled';
  startedAt: string;
  completedAt?: string;
  correlationId: string;
  policyVersion: string;
}

export interface AgentRunStep {
  id: string; // UUID v4
  agentRunId: string;
  sequence: number;
  stepType: string;
  toolName: string;
  inputRedacted: Record<string, unknown>;
  outputSummary: string;
  outcome: 'ok' | 'denied' | 'error' | 'unavailable';
  durationMs: number;
  createdAt: string;
}

export interface LaunchInvestigationDto {
  incidentId: string;
  preferredProvider?: string;
  agentIdentityName?: string;
}

