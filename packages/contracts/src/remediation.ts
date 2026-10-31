/**
 * Remediation Action Catalogue, Approvals & Verification Contracts
 * Spec Feature 8, Feature 9, Appendix B.2, B.5, Appendix C, ADR-006
 */

export type RemediationActionType =
  | 'restart_demo_service'
  | 'rollback_demo_deployment'
  | 'disable_demo_feature_flag'
  | 'clear_demo_test_queue'
  | 'simulate_remediation';

export type RemediationProposalStatus =
  | 'proposed'
  | 'pending_approval'
  | 'approved'
  | 'executing'
  | 'succeeded'
  | 'failed'
  | 'simulated'
  | 'rejected'
  | 'cancelled'
  | 'expired';

export type RemediationRisk = 'low' | 'medium' | 'high' | 'critical';

export type ApprovalDecision = 'approved' | 'rejected';

export interface PreconditionItem {
  check: string;
  required: boolean;
  passed?: boolean;
}

export interface RollbackPlan {
  action: string;
  risk: string;
  steps: string[];
}

export interface ApprovalRecord {
  id: string; // UUID v4
  proposalId: string;
  proposalVersion: number;
  approverId: string;
  decision: ApprovalDecision;
  reason: string;
  paramsHash: string;
  targetService: string;
  preconditionsSnapshot: Record<string, boolean>;
  decidedAt: string; // ISO-8601 UTC
  expiresAt: string; // ISO-8601 UTC
}

export interface RemediationProposal {
  id: string; // UUID v4
  incidentId: string;
  actionType: RemediationActionType;
  target: string;
  targetEnvironment: string;
  status: RemediationProposalStatus;
  version: number;
  params: Record<string, unknown>;
  paramsHash: string;
  risk: RemediationRisk;
  preconditions: PreconditionItem[];
  rollbackPlan: RollbackPlan;
  evidenceIds: string[];
  rationale: string;
  expectedOutcome: string;
  idempotencyKey: string;
  expiresAt: string; // ISO-8601 UTC
  approvals?: ApprovalRecord[];
  latestApproval?: ApprovalRecord;
  createdAt: string; // ISO-8601 UTC
  updatedAt: string; // ISO-8601 UTC
  executedAt?: string;
  executedBy?: string;
}

export interface CreateProposalDto {
  incidentId: string;
  actionType: RemediationActionType;
  target: string;
  targetEnvironment?: string;
  params: Record<string, unknown>;
  risk: RemediationRisk;
  preconditions: PreconditionItem[];
  rollbackPlan: RollbackPlan;
  evidenceIds?: string[];
  rationale: string;
  expectedOutcome: string;
  ttlMinutes?: number;
  idempotencyKey?: string;
}

export interface UpdateProposalDto {
  params?: Record<string, unknown>;
  risk?: RemediationRisk;
  preconditions?: PreconditionItem[];
  rollbackPlan?: RollbackPlan;
  rationale?: string;
  expectedOutcome?: string;
}

export interface ApproveProposalDto {
  proposalVersion: number;
  reason: string;
  ttlMinutes?: number;
}

export interface RejectProposalDto {
  proposalVersion: number;
  reason: string;
}

export interface CancelProposalDto {
  reason: string;
}

export interface ExecuteRemediationDto {
  proposalVersion: number;
  mode?: 'simulate' | 'demo';
}

export interface ActionExecutionRecord {
  id: string; // UUID v4
  proposalId: string;
  status: 'pending' | 'running' | 'completed' | 'failed';
  mode: 'simulate' | 'demo';
  startedAt: string; // ISO-8601 UTC
  completedAt?: string; // ISO-8601 UTC
  result: Record<string, unknown>;
  idempotencyKey: string;
  executionLog: string[];
}

export type VerificationOutcome = 'IMPROVED' | 'NOT_IMPROVED' | 'UNKNOWN';

export interface VerificationResult {
  id: string; // UUID v4
  executionId: string;
  proposalId: string;
  incidentId: string;
  outcome: VerificationOutcome;
  preMeasurements: Record<string, number>;
  postMeasurements: Record<string, number>;
  thresholds: Record<string, number>;
  sampleCount: number;
  explanation: string;
  evaluatedAt: string; // ISO-8601 UTC
  isConclusive: boolean;
}

