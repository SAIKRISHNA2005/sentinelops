/**
 * Remediation Controller
 * Traceability: Spec Feature 9, Appendix B.2, Appendix C
 * Author: Sai Krishnaa (Backend & Platform Lead)
 */

import { RemediationService } from './remediation.service.ts';
import type { UserContext } from './remediation.service.ts';
import type {
  CreateProposalDto,
  UpdateProposalDto,
  ApproveProposalDto,
  RejectProposalDto,
  CancelProposalDto,
  ExecuteRemediationDto,
} from '@sentinelops/contracts';

export class RemediationController {
  private readonly remediationService: RemediationService;

  constructor(remediationService: RemediationService = new RemediationService()) {
    this.remediationService = remediationService;
  }

  private extractUser(req?: any): UserContext {
    const headers = req?.headers || {};
    const roleHeader = (headers['x-user-role'] as string) || req?.user?.role || 'operator';
    const userIdHeader = (headers['x-user-id'] as string) || req?.user?.id || 'user-1';
    const emailHeader = (headers['x-user-email'] as string) || req?.user?.email || 'operator@sentinelops.test';
    const isAgent = headers['x-agent-identity'] === 'true' || headers['x-user-type'] === 'ai_agent';

    return {
      id: userIdHeader,
      email: emailHeader,
      role: (roleHeader.toLowerCase() as UserContext['role']) || 'operator',
      isAgent: Boolean(isAgent),
    };
  }

  public listProposals(incidentId?: string) {
    const items = this.remediationService.listProposals(incidentId);
    return {
      items,
      total: items.length,
    };
  }

  public getProposal(id: string) {
    return this.remediationService.getProposal(id);
  }

  public createProposal(dto: CreateProposalDto, req?: any) {
    const user = this.extractUser(req);
    return this.remediationService.createProposal(dto, user);
  }

  public updateProposal(id: string, dto: UpdateProposalDto, req?: any) {
    const user = this.extractUser(req);
    return this.remediationService.updateProposal(id, dto, user);
  }

  public approveProposal(id: string, dto: ApproveProposalDto, idempotencyKey?: string, req?: any) {
    const user = this.extractUser(req);
    return this.remediationService.approveProposal(id, dto, user);
  }

  public rejectProposal(id: string, dto: RejectProposalDto, req?: any) {
    const user = this.extractUser(req);
    return this.remediationService.rejectProposal(id, dto, user);
  }

  public cancelProposal(id: string, dto: CancelProposalDto, req?: any) {
    const user = this.extractUser(req);
    return this.remediationService.cancelProposal(id, dto, user);
  }

  public async executeProposal(id: string, dto: ExecuteRemediationDto, idempotencyKey?: string, req?: any) {
    const user = this.extractUser(req);
    return this.remediationService.executeRemediation(id, dto, user, idempotencyKey);
  }

  public getVerification(executionId: string) {
    return this.remediationService.getVerification(executionId);
  }
}
