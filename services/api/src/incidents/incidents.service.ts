/**
 * Incidents Domain Service
 * Traceability: Spec §6, §8.4, §9, Appendix Q.3 Invariants
 * Authors: Sai Krishnaa (Backend & Platform Lead)
 */

import {
  type IncidentDetail,
  type IncidentSummary,
  type CreateIncidentDto,
  type UpdateIncidentDto,
  UUID_V4_REGEX,
} from '../contracts.ts';
import { IncidentsRepository } from './incidents.repository.ts';
import {
  createConflictError,
  createNotFoundError,
  createValidationError,
} from '../common/filters/problem-details-exception.filter.ts';

export class IncidentsService {
  private readonly repository: IncidentsRepository;

  constructor(repository: IncidentsRepository = new IncidentsRepository()) {
    this.repository = repository;
  }

  public async getIncidents(): Promise<IncidentSummary[]> {
    return this.repository.findAll();
  }

  public async getIncidentById(id: string): Promise<IncidentDetail> {
    if (!UUID_V4_REGEX.test(id)) {
      throw createValidationError([{ name: 'id', reason: 'Must be a valid UUID v4' }], `/api/v1/incidents/${id}`);
    }

    const incident = await this.repository.findById(id);
    if (!incident) {
      throw createNotFoundError('Incident', id, `/api/v1/incidents/${id}`);
    }

    return incident;
  }

  public async createIncident(dto: CreateIncidentDto): Promise<IncidentDetail> {
    const invalidParams: Array<{ name: string; reason: string }> = [];

    if (!dto.title || dto.title.trim().length === 0) {
      invalidParams.push({ name: 'title', reason: 'Title cannot be empty' });
    }
    if (!['critical', 'high', 'medium', 'low'].includes(dto.severity)) {
      invalidParams.push({ name: 'severity', reason: 'Must be one of: critical, high, medium, low' });
    }
    if (!['production', 'staging', 'development'].includes(dto.environment)) {
      invalidParams.push({ name: 'environment', reason: 'Must be one of: production, staging, development' });
    }
    if (!dto.serviceId || !UUID_V4_REGEX.test(dto.serviceId)) {
      invalidParams.push({ name: 'serviceId', reason: 'Must be a valid UUID v4' });
    }

    if (invalidParams.length > 0) {
      throw createValidationError(invalidParams, '/api/v1/incidents');
    }

    const crypto = await import('node:crypto');
    const newId = crypto.randomUUID();
    const incidentNumber = `INC-${Math.floor(1000 + Math.random() * 9000)}`;

    return this.repository.create({
      ...dto,
      id: newId,
      incidentNumber,
      serviceName: 'checkout-service',
    });
  }

  public async updateIncident(id: string, dto: UpdateIncidentDto): Promise<IncidentDetail> {
    const existing = await this.getIncidentById(id);

    // Optimistic Concurrency Control Invariant (Appendix Q.3)
    if (dto.version !== existing.version) {
      throw createConflictError(
        `Optimistic concurrency violation: client provided version ${dto.version}, but current database version is ${existing.version}.`,
        `/api/v1/incidents/${id}`
      );
    }

    const updated: IncidentDetail = {
      ...existing,
      title: dto.title ?? existing.title,
      severity: dto.severity ?? existing.severity,
      status: dto.status ?? existing.status,
      summary: dto.summary ?? existing.summary,
      rootCauseHypothesis: dto.rootCauseHypothesis ?? existing.rootCauseHypothesis,
      version: existing.version + 1,
      updatedAt: new Date().toISOString(),
    };

    return this.repository.update(id, updated);
  }

  public async archiveIncident(id: string): Promise<{ success: boolean; id: string }> {
    await this.getIncidentById(id);
    const deleted = await this.repository.softDelete(id);
    return { success: deleted, id };
  }
}
