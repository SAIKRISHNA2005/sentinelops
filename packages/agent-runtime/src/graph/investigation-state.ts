/**
 * Bounded LangGraph Investigation Typed State
 * Traceability: Spec §11.5, §11.6, Task 6
 * Authors: Sai Krishnaa (Backend & Platform Lead)
 */

import type {
  EvidencePackage,
  Hypothesis,
  InvestigationEvent,
  InvestigationResultStatus,
  InvestigationStatus,
} from '@sentinelops/contracts';
import type { ToolResult } from '../tools/tool.interface.ts';

export interface InvestigationGraphState {
  readonly investigationId: string;
  readonly incidentId: string;
  readonly incidentNumber: string;
  readonly serviceName: string;
  readonly environment: string;

  // Stored immutable evidence context
  evidencePackage?: EvidencePackage;
  readonly validEvidenceIds: Set<string>;

  // Tool execution & loop bounds
  toolCallsCount: number;
  maxToolCalls: number; // Max 8
  toolHistory: ToolResult[];

  // Hypothesis & analysis findings
  candidateHypotheses: Hypothesis[];
  primaryHypothesis?: Hypothesis;
  citedEvidenceIds: Set<string>;
  unsupportedEvidenceIds: string[];

  // Status and lifecycle
  status: InvestigationStatus;
  resultStatus: InvestigationResultStatus;
  aiStatus: 'ready' | 'analyzing' | 'degraded' | 'unavailable';
  providerUsed: string;
  modelUsed: string;

  // Final post-mortem content
  summary: string;
  recommendedActions: string[];
  limitations: string[];

  // Event stream recording
  events: InvestigationEvent[];
  eventSequence: number;

  startTime: number;
  durationMs: number;
}

