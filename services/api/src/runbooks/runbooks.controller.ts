/**
 * Runbooks Controller
 * Traceability: Spec Feature 7, Feature 11, Appendix J
 * Author: Sai Krishnaa (Backend & Platform Lead)
 */

import { RunbooksService } from './runbooks.service.ts';
import type {
  CreateRunbookDto,
  UpdateRunbookDto,
  RunbookCategory,
} from '@sentinelops/contracts';

export class RunbooksController {
  private readonly runbooksService: RunbooksService;

  constructor(runbooksService: RunbooksService = new RunbooksService()) {
    this.runbooksService = runbooksService;
  }

  public listRunbooks(category?: RunbookCategory, serviceId?: string, includeArchived?: string | boolean) {
    const isArchived = includeArchived === true || includeArchived === 'true';
    const items = this.runbooksService.listRunbooks({
      q: '',
      category,
      serviceId,
      includeArchived: isArchived,
    });
    return { items, total: items.length };
  }

  public searchRunbooks(q?: string, category?: RunbookCategory, serviceId?: string, includeArchived?: string | boolean) {
    const isArchived = includeArchived === true || includeArchived === 'true';
    return this.runbooksService.searchRunbooks({
      q: q || '',
      category,
      serviceId,
      includeArchived: isArchived,
    });
  }

  public getRunbook(id: string) {
    return this.runbooksService.getRunbook(id);
  }

  public getRunbookVersion(id: string, version: number) {
    return this.runbooksService.getRunbookVersion(id, version);
  }

  public createRunbook(dto: CreateRunbookDto, user: { id: string; role: string }) {
    return this.runbooksService.createRunbook(dto, user);
  }

  public updateRunbook(id: string, dto: UpdateRunbookDto, user: { id: string; role: string }) {
    return this.runbooksService.updateRunbook(id, dto, user);
  }

  public archiveRunbook(id: string, user: { id: string; role: string }) {
    return this.runbooksService.archiveRunbook(id, user);
  }
}

export class SimilarIncidentsController {
  private readonly runbooksService: RunbooksService;

  constructor(runbooksService: RunbooksService = new RunbooksService()) {
    this.runbooksService = runbooksService;
  }

  public findSimilarIncidents(
    incidentId: string,
    errorSignature?: string,
    serviceName?: string,
    limit?: string | number
  ) {
    const limitNum = typeof limit === 'string' ? parseInt(limit, 10) : limit || 5;
    return this.runbooksService.findSimilarIncidents({
      incidentId,
      errorSignature,
      serviceName,
      limit: limitNum,
    });
  }
}
