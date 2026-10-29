/**
 * Incidents REST Controller
 * Traceability: Spec §6, §8.4, §9, Feature 4, Appendix A (RBAC), Appendix B.1
 * Authors: Sai Krishnaa (Backend & Platform Lead)
 */

import { IncidentsService } from './incidents.service.ts';
import { RolesGuard } from '../common/guards/roles.guard.ts';
import type {
  CreateIncidentDto,
  UpdateIncidentDto,
  TransitionIncidentDto,
  AssignIncidentDto,
  CreateIncidentCommentDto,
  IncidentStatus,
  IncidentSeverity,
  UserRole,
} from '../contracts.ts';

export class IncidentsController {
  private readonly operatorGuard = new RolesGuard(['admin', 'responder', 'operator']);
  private readonly adminGuard = new RolesGuard(['admin']);
  private readonly service: IncidentsService;

  constructor(service: IncidentsService = new IncidentsService()) {
    this.service = service;
  }

  public async getAll(filter?: {
    status?: IncidentStatus;
    severity?: IncidentSeverity;
    serviceId?: string;
  }) {
    return this.service.getIncidents(filter);
  }

  public async getOne(id: string) {
    return this.service.getIncidentById(id);
  }

  public async create(dto: CreateIncidentDto, user?: { id?: string; name?: string; role?: UserRole }) {
    this.operatorGuard.canActivate(user?.role);
    return this.service.createIncident(dto, user);
  }

  public async transition(
    id: string,
    dto: TransitionIncidentDto,
    user?: { id?: string; name?: string; role?: UserRole }
  ) {
    this.operatorGuard.canActivate(user?.role);
    return this.service.transitionIncident(id, dto, user);
  }

  public async assign(
    id: string,
    dto: AssignIncidentDto,
    user?: { id?: string; name?: string; role?: UserRole }
  ) {
    this.operatorGuard.canActivate(user?.role);
    return this.service.assignIncident(id, dto, user);
  }

  public async getEvents(id: string) {
    return this.service.getTimelineEvents(id);
  }

  public async addComment(
    id: string,
    dto: CreateIncidentCommentDto,
    user?: { id?: string; name?: string; role?: UserRole }
  ) {
    this.operatorGuard.canActivate(user?.role);
    return this.service.addComment(id, dto, user);
  }

  public async getReopens(id: string) {
    return this.service.getReopenHistory(id);
  }

  public async update(
    id: string,
    dto: UpdateIncidentDto,
    user?: { id?: string; name?: string; role?: UserRole }
  ) {
    this.operatorGuard.canActivate(user?.role);
    return this.service.updateIncident(id, dto, user);
  }

  public async delete(id: string, user?: { id?: string; name?: string; role?: UserRole }) {
    this.adminGuard.canActivate(user?.role);
    return this.service.archiveIncident(id, user);
  }
}
