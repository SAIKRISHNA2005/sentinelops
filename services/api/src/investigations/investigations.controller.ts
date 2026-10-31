/**
 * AI Investigation REST Controller
 * Traceability: Spec §11.5, §11.6, Task 3, Task 9
 * Authors: Sai Krishnaa (Backend & Platform Lead)
 */

import { InvestigationsService } from './investigations.service.ts';
import { ProblemDetailsError } from '../common/filters/problem-details-exception.filter.ts';
import type { EvidencePackage } from '@sentinelops/contracts';

export class InvestigationsController {
  private readonly investigationsService: InvestigationsService;

  constructor(investigationsService: InvestigationsService) {
    this.investigationsService = investigationsService;
  }

  public async launchInvestigation(
    incidentId: string,
    body: { evidencePackage?: EvidencePackage } = {},
    userRole?: string
  ) {
    if (userRole === 'viewer') {
      throw new ProblemDetailsError({
        status: 403,
        title: 'Forbidden',
        detail: 'Role "viewer" is restricted from launching automated investigations. Responder or Admin role required.',
      });
    }

    const investigation = await this.investigationsService.launchInvestigation(
      incidentId,
      body.evidencePackage,
      userRole || 'responder'
    );

    return investigation;
  }

  public getInvestigation(id: string) {
    const investigation = this.investigationsService.getInvestigation(id);
    if (!investigation) {
      throw new ProblemDetailsError({
        status: 404,
        title: 'Not Found',
        detail: `Investigation with ID "${id}" was not found.`,
      });
    }

    return investigation;
  }
}

