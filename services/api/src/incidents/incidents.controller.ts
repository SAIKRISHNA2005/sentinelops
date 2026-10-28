/**
 * Incidents REST Controller
 * Traceability: Spec §6, §8.4, §9
 * Authors: Sai Krishnaa (Backend & Platform Lead)
 */

import { IncidentsService } from './incidents.service.ts';
import { RolesGuard } from '../common/guards/roles.guard.ts';
import type { CreateIncidentDto, UpdateIncidentDto, UserRole } from '../contracts.ts';

export class IncidentsController {
  private operatorGuard = new RolesGuard(['admin', 'operator']);
  private adminGuard = new RolesGuard(['admin']);
  private readonly service: IncidentsService;

  constructor(service: IncidentsService = new IncidentsService()) {
    this.service = service;
  }

  public async getAll() {
    return this.service.getIncidents();
  }

  public async getOne(id: string) {
    return this.service.getIncidentById(id);
  }

  public async create(dto: CreateIncidentDto, userRole?: UserRole) {
    this.operatorGuard.canActivate(userRole);
    return this.service.createIncident(dto);
  }

  public async update(id: string, dto: UpdateIncidentDto, userRole?: UserRole) {
    this.operatorGuard.canActivate(userRole);
    return this.service.updateIncident(id, dto);
  }

  public async delete(id: string, userRole?: UserRole) {
    this.adminGuard.canActivate(userRole);
    return this.service.archiveIncident(id);
  }
}
