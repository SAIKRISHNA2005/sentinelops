import type {
  RemediationProposal,
  CreateProposalDto,
  UpdateProposalDto,
  ApproveProposalDto,
  RejectProposalDto,
  CancelProposalDto,
  ExecuteRemediationDto,
  ActionExecutionRecord,
  ApprovalRecord,
  VerificationResult,
} from '@sentinelops/contracts';
import {
  validateActionParams,
  computeParamsHash,
  evaluatePreconditions,
} from './action-catalog.ts';
import {
  createConflictError,
  createNotFoundError,
  createForbiddenError,
  createBadRequestError,
  createUnprocessableEntityError,
} from '../common/filters/problem-details-exception.filter.ts';
import { SimulatedExecutor } from './simulated-executor.service.ts';
import { DemoExecutor } from './demo-executor.service.ts';
import { VerificationService } from './verification.service.ts';
import { CacheService } from '../cache/cache.service.ts';

export interface UserContext {
  id: string;
  email: string;
  role: 'viewer' | 'operator' | 'admin' | 'responder';
  isAgent?: boolean;
}

export class RemediationService {
  // In-memory backing stores with DB schema parity
  private proposals: Map<string, RemediationProposal> = new Map();
  private approvals: Map<string, ApprovalRecord[]> = new Map();
  private executions: Map<string, ActionExecutionRecord> = new Map();
  private verificationResults: Map<string, VerificationResult> = new Map();
  private executionIdempotency: Map<string, { execution: ActionExecutionRecord; verification: VerificationResult }> = new Map();

  private readonly simulatedExecutor: SimulatedExecutor;
  private readonly demoExecutor: DemoExecutor;
  private readonly verificationService: VerificationService;
  private readonly cacheService?: CacheService;

  constructor(
    simulatedExecutor: SimulatedExecutor,
    demoExecutor: DemoExecutor,
    verificationService: VerificationService,
    cacheService?: CacheService
  ) {
    this.simulatedExecutor = simulatedExecutor;
    this.demoExecutor = demoExecutor;
    this.verificationService = verificationService;
    this.cacheService = cacheService;
    this.seedCanonicalProposal();
  }

  public getCacheService(): CacheService | undefined {
    return this.cacheService;
  }

  private seedCanonicalProposal(): void {
    const defaultParams = { service: 'checkout-api' };
    const prop: RemediationProposal = {
      id: 'prop-canonical-checkout',
      incidentId: 'inc-0001-uuid',
      actionType: 'restart_demo_service',
      target: 'checkout-api',
      targetEnvironment: 'demo',
      status: 'pending_approval',
      version: 1,
      params: defaultParams,
      paramsHash: computeParamsHash(defaultParams),
      risk: 'low',
      preconditions: [
        { check: 'Service checkout-api exists in service registry', required: true, passed: true },
        { check: 'Service not restarted within last 5 minutes', required: true, passed: true },
      ],
      rollbackPlan: {
        action: 'restart_demo_service',
        risk: 'low',
        steps: ['Verify service process restarts cleanly', 'Check health probes'],
      },
      evidenceIds: ['ev-001', 'ev-002'],
      rationale: 'Restarting checkout-api flushes saturated database pool connections.',
      expectedOutcome: 'Error rate drops below 1% within 60 seconds.',
      idempotencyKey: 'idem-prop-seed-001',
      expiresAt: new Date(Date.now() + 120 * 60 * 1000).toISOString(),
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    this.proposals.set(prop.id, prop);
  }

  public listProposals(incidentId?: string): RemediationProposal[] {
    const now = Date.now();
    const result: RemediationProposal[] = [];

    for (const prop of this.proposals.values()) {
      if (
        (prop.status === 'pending_approval' || prop.status === 'approved') &&
        new Date(prop.expiresAt).getTime() <= now
      ) {
        prop.status = 'expired';
        prop.updatedAt = new Date().toISOString();
      }

      if (!incidentId || prop.incidentId === incidentId) {
        prop.approvals = this.approvals.get(prop.id) || [];
        prop.latestApproval = prop.approvals[prop.approvals.length - 1];
        result.push(prop);
      }
    }

    return result;
  }

  public getProposal(id: string): RemediationProposal {
    const prop = this.proposals.get(id);
    if (!prop) {
      throw createNotFoundError('Remediation proposal', id);
    }

    if (
      (prop.status === 'pending_approval' || prop.status === 'approved') &&
      new Date(prop.expiresAt).getTime() <= Date.now()
    ) {
      prop.status = 'expired';
      prop.updatedAt = new Date().toISOString();
    }

    prop.approvals = this.approvals.get(prop.id) || [];
    prop.latestApproval = prop.approvals[prop.approvals.length - 1];
    return prop;
  }

  public createProposal(dto: CreateProposalDto, user: UserContext): RemediationProposal {
    if (user.role === 'viewer') {
      throw createForbiddenError('Public viewer role is not authorized to create remediation proposals.');
    }

    const validatedParams = validateActionParams(dto.actionType, dto.params);
    const paramsHash = computeParamsHash(validatedParams);
    const preconditions = evaluatePreconditions(dto.actionType, dto.target, validatedParams);

    const ttlMinutes = dto.ttlMinutes || 120;
    const expiresAt = new Date(Date.now() + ttlMinutes * 60 * 1000).toISOString();

    const proposal: RemediationProposal = {
      id: 'prop-' + Math.random().toString(36).slice(2, 11),
      incidentId: dto.incidentId,
      actionType: dto.actionType,
      target: dto.target,
      targetEnvironment: dto.targetEnvironment || 'demo',
      status: 'pending_approval',
      version: 1,
      params: validatedParams,
      paramsHash,
      risk: dto.risk,
      preconditions: dto.preconditions && dto.preconditions.length > 0 ? dto.preconditions : preconditions,
      rollbackPlan: dto.rollbackPlan,
      evidenceIds: dto.evidenceIds || [],
      rationale: dto.rationale,
      expectedOutcome: dto.expectedOutcome,
      idempotencyKey: dto.idempotencyKey || `idem-prop-${Date.now()}`,
      expiresAt,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    this.proposals.set(proposal.id, proposal);
    return proposal;
  }

  public updateProposal(id: string, dto: UpdateProposalDto, user: UserContext): RemediationProposal {
    if (user.role === 'viewer') {
      throw createForbiddenError('Public viewer role is not authorized to update proposals.');
    }

    const proposal = this.getProposal(id);

    if (proposal.status === 'executing' || proposal.status === 'succeeded' || proposal.status === 'simulated') {
      throw createConflictError(`Cannot edit proposal in terminal or executing state '${proposal.status}'.`);
    }

    if (dto.params) {
      proposal.params = validateActionParams(proposal.actionType, dto.params);
      proposal.paramsHash = computeParamsHash(proposal.params);
    }
    if (dto.risk) proposal.risk = dto.risk;
    if (dto.preconditions) proposal.preconditions = dto.preconditions;
    if (dto.rollbackPlan) proposal.rollbackPlan = dto.rollbackPlan;
    if (dto.rationale) proposal.rationale = dto.rationale;
    if (dto.expectedOutcome) proposal.expectedOutcome = dto.expectedOutcome;

    proposal.version += 1;
    proposal.status = 'pending_approval';
    proposal.updatedAt = new Date().toISOString();

    this.approvals.set(proposal.id, []);
    return proposal;
  }

  public approveProposal(id: string, dto: ApproveProposalDto, user: UserContext): ApprovalRecord {
    if (user.role === 'viewer') {
      throw createForbiddenError('Public viewer role is strictly prohibited from approving remediation actions.');
    }

    if (user.isAgent) {
      throw createForbiddenError('AI agent identities can never approve remediation proposals. Human approval is strictly required.');
    }

    const proposal = this.getProposal(id);

    if (dto.proposalVersion !== proposal.version) {
      throw createConflictError(
        `Approval version mismatch. Provided version ${dto.proposalVersion}, but active proposal is at version ${proposal.version}. Re-approval required.`
      );
    }

    if (proposal.status !== 'pending_approval') {
      throw createBadRequestError(`Cannot approve proposal in status '${proposal.status}'. Must be 'pending_approval'.`);
    }

    if (new Date(proposal.expiresAt).getTime() <= Date.now()) {
      proposal.status = 'expired';
      throw createUnprocessableEntityError('Cannot approve expired proposal. Expiration window has passed.');
    }

    const preconditionsSnapshot: Record<string, boolean> = {};
    for (const p of proposal.preconditions) {
      preconditionsSnapshot[p.check] = p.passed !== false;
    }

    const ttlMinutes = dto.ttlMinutes || 120;
    const approval: ApprovalRecord = {
      id: 'appr-' + Math.random().toString(36).slice(2, 11),
      proposalId: proposal.id,
      proposalVersion: proposal.version,
      approverId: user.id || user.email,
      decision: 'approved',
      reason: dto.reason || 'Approved by authorized operator.',
      paramsHash: proposal.paramsHash,
      targetService: proposal.target,
      preconditionsSnapshot,
      decidedAt: new Date().toISOString(),
      expiresAt: new Date(Date.now() + ttlMinutes * 60 * 1000).toISOString(),
    };

    const existingApprovals = this.approvals.get(proposal.id) || [];
    existingApprovals.push(approval);
    this.approvals.set(proposal.id, existingApprovals);

    proposal.status = 'approved';
    proposal.updatedAt = new Date().toISOString();

    return approval;
  }

  public rejectProposal(id: string, dto: RejectProposalDto, user: UserContext): ApprovalRecord {
    if (user.role === 'viewer') {
      throw createForbiddenError('Public viewer role is not authorized to reject proposals.');
    }

    const proposal = this.getProposal(id);

    const approval: ApprovalRecord = {
      id: 'appr-' + Math.random().toString(36).slice(2, 11),
      proposalId: proposal.id,
      proposalVersion: proposal.version,
      approverId: user.id || user.email,
      decision: 'rejected',
      reason: dto.reason || 'Rejected by operator.',
      paramsHash: proposal.paramsHash,
      targetService: proposal.target,
      preconditionsSnapshot: {},
      decidedAt: new Date().toISOString(),
      expiresAt: new Date().toISOString(),
    };

    const existingApprovals = this.approvals.get(proposal.id) || [];
    existingApprovals.push(approval);
    this.approvals.set(proposal.id, existingApprovals);

    proposal.status = 'rejected';
    proposal.updatedAt = new Date().toISOString();

    return approval;
  }

  public cancelProposal(id: string, dto: CancelProposalDto, user: UserContext): RemediationProposal {
    if (user.role === 'viewer') {
      throw createForbiddenError('Public viewer role is not authorized to cancel proposals.');
    }

    const proposal = this.getProposal(id);

    if (proposal.status === 'executing' || proposal.status === 'succeeded' || proposal.status === 'simulated') {
      throw createConflictError(`Cannot cancel proposal in state '${proposal.status}'.`);
    }

    proposal.status = 'cancelled';
    proposal.updatedAt = new Date().toISOString();

    return proposal;
  }

  public async executeRemediation(
    id: string,
    dto: ExecuteRemediationDto,
    user: UserContext,
    idempotencyKey?: string
  ): Promise<{ execution: ActionExecutionRecord; verification: VerificationResult }> {
    if (user.role === 'viewer') {
      throw createForbiddenError('Public viewer role cannot execute remediation actions.');
    }

    const key = idempotencyKey || `idem-exec-${id}-${dto.proposalVersion}`;
    if (this.executionIdempotency.has(key)) {
      return this.executionIdempotency.get(key)!;
    }

    const proposal = this.getProposal(id);

    if (proposal.status !== 'approved') {
      throw createBadRequestError(
        `Remediation proposal must be in 'approved' status to execute. Current status: '${proposal.status}'.`
      );
    }

    const approvals = this.approvals.get(proposal.id) || [];
    const latestApproval = approvals[approvals.length - 1];

    if (!latestApproval || latestApproval.decision !== 'approved') {
      throw createBadRequestError('Proposal does not possess a valid approval record.');
    }

    if (latestApproval.proposalVersion !== proposal.version) {
      throw createConflictError(
        `Approval was bound to version ${latestApproval.proposalVersion}, but current proposal is version ${proposal.version}. Approval is invalidated.`
      );
    }

    if (dto.proposalVersion !== proposal.version) {
      throw createConflictError(
        `Execution requested version ${dto.proposalVersion}, but proposal is at version ${proposal.version}.`
      );
    }

    const now = Date.now();
    if (new Date(proposal.expiresAt).getTime() <= now) {
      proposal.status = 'expired';
      throw createUnprocessableEntityError('Proposal has expired and cannot be executed.');
    }

    if (new Date(latestApproval.expiresAt).getTime() <= now) {
      proposal.status = 'expired';
      throw createUnprocessableEntityError('Approval TTL has expired. Re-approval required.');
    }

    const failingPreconditions = proposal.preconditions.filter((p) => p.required && p.passed === false);
    if (failingPreconditions.length > 0) {
      throw createBadRequestError(
        `Precondition failed: ${failingPreconditions.map((p) => p.check).join(', ')}`
      );
    }

    const configuredMode = (process.env.REMEDIATION_EXECUTION_MODE || 'simulate').toLowerCase();
    const executionMode: 'simulate' | 'demo' = configuredMode === 'demo' ? 'demo' : 'simulate';

    proposal.status = 'executing';
    const executionId = 'exec-' + Math.random().toString(36).slice(2, 11);

    let executionOutcome: {
      success: boolean;
      mode: 'simulate' | 'demo';
      logs: string[];
      output: Record<string, unknown>;
    };

    if (executionMode === 'simulate') {
      executionOutcome = await this.simulatedExecutor.execute(
        proposal.actionType,
        proposal.target,
        proposal.params,
        executionId
      );
    } else {
      executionOutcome = await this.demoExecutor.execute(
        proposal.actionType,
        proposal.target,
        proposal.params,
        executionId
      );
    }

    const executionRecord: ActionExecutionRecord = {
      id: executionId,
      proposalId: proposal.id,
      status: executionOutcome.success ? 'completed' : 'failed',
      mode: executionMode,
      startedAt: new Date(Date.now() - 50).toISOString(),
      completedAt: new Date().toISOString(),
      result: executionOutcome.output,
      idempotencyKey: key,
      executionLog: executionOutcome.logs,
    };

    this.executions.set(executionId, executionRecord);

    proposal.status = executionMode === 'simulate' ? 'simulated' : 'succeeded';
    proposal.executedAt = executionRecord.completedAt;
    proposal.executedBy = user.id || user.email;
    proposal.updatedAt = new Date().toISOString();

    const isExplicitNoChange = proposal.actionType === 'simulate_remediation' && proposal.params.effect === 'no_change';
    const postSamples = isExplicitNoChange
      ? [8.5, 9.1, 8.8]
      : [0.12, 0.08, 0.15];

    const verification = this.verificationService.evaluateRecovery({
      executionId,
      proposalId: proposal.id,
      incidentId: proposal.incidentId,
      targetService: proposal.target,
      actionType: proposal.actionType,
      baselineMetric: 0.1,
      alertThreshold: 1.0,
      postExecutionSamples: postSamples,
      minSamplesRequired: 3,
    });

    this.verificationResults.set(verification.id, verification);

    const result = { execution: executionRecord, verification };
    this.executionIdempotency.set(key, result);

    if (this.cacheService) {
      await this.cacheService.invalidateDomain('remediation');
      await this.cacheService.invalidateDomain('services');
    }

    return result;
  }

  public getVerification(executionId: string): VerificationResult {
    for (const v of this.verificationResults.values()) {
      if (v.executionId === executionId) {
        return v;
      }
    }
    throw createNotFoundError('Verification result for execution', executionId);
  }
}
