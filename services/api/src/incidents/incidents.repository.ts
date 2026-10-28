/**
 * Incidents Authoritative Repository
 * Traceability: Spec §6, §8, §9, Appendix Q.3 Invariants
 * Authors: Sai Krishnaa (Backend & Platform Lead)
 */

import type { IncidentDetail, IncidentSummary, CreateIncidentDto, UpdateIncidentDto } from '../contracts.ts';

export class IncidentsRepository {
  private inMemoryStore: Map<string, IncidentDetail> = new Map();

  constructor() {
    this.seedDefaultFixture();
  }

  private seedDefaultFixture(): void {
    const defaultIncident: IncidentDetail = {
      id: 'a8098c1a-f86e-41da-ad1a-00112444be1e',
      incidentNumber: 'INC-0001',
      title: 'High HTTP 500 error rate in checkout-service following v1.4.2 deployment',
      severity: 'critical',
      status: 'investigating',
      environment: 'production',
      serviceId: '1b9d6bcd-bbfd-4b2d-9b5d-ab8dfbbd4bed',
      serviceName: 'checkout-service',
      version: 1,
      isFixture: true,
      detectedAt: '2026-10-28T12:05:00.000Z',
      updatedAt: '2026-10-28T12:06:30.000Z',
      summary: 'Sudden spike in checkout payment processing failures and database connection timeouts after release commit 9f8e7d6.',
      rootCauseHypothesis: 'Database pool size misconfiguration in deployment manifest under heavy checkout traffic.',
      affectedComponents: ['checkout-service', 'payment-gateway-adapter', 'postgres-cluster'],
      evidenceIds: ['c4a1b2c3-d4e5-4f6a-8b9c-0d1e2f3a4b5c', 'd5b2c3d4-e5f6-4a7b-9c0d-1e2f3a4b5c6d'],
    };

    this.inMemoryStore.set(defaultIncident.id, defaultIncident);
  }

  public async findAll(): Promise<IncidentSummary[]> {
    const list: IncidentSummary[] = [];
    for (const incident of this.inMemoryStore.values()) {
      if (!incident.archivedAt) {
        list.push({
          id: incident.id,
          incidentNumber: incident.incidentNumber,
          title: incident.title,
          severity: incident.severity,
          status: incident.status,
          environment: incident.environment,
          serviceId: incident.serviceId,
          serviceName: incident.serviceName,
          version: incident.version,
          isFixture: incident.isFixture,
          detectedAt: incident.detectedAt,
          updatedAt: incident.updatedAt,
        });
      }
    }
    return list;
  }

  public async findById(id: string): Promise<IncidentDetail | null> {
    const record = this.inMemoryStore.get(id);
    if (!record || record.archivedAt) {
      return null;
    }
    return { ...record };
  }

  public async create(dto: CreateIncidentDto & { id: string; incidentNumber: string; serviceName: string }): Promise<IncidentDetail> {
    const now = new Date().toISOString();
    const newIncident: IncidentDetail = {
      id: dto.id,
      incidentNumber: dto.incidentNumber,
      title: dto.title,
      severity: dto.severity,
      status: 'investigating',
      environment: dto.environment,
      serviceId: dto.serviceId,
      serviceName: dto.serviceName,
      summary: dto.summary,
      affectedComponents: [dto.serviceName],
      evidenceIds: [],
      version: 1,
      isFixture: dto.isFixture ?? true,
      detectedAt: now,
      updatedAt: now,
    };

    this.inMemoryStore.set(newIncident.id, newIncident);
    return { ...newIncident };
  }

  public async update(id: string, updatedRecord: IncidentDetail): Promise<IncidentDetail> {
    this.inMemoryStore.set(id, updatedRecord);
    return { ...updatedRecord };
  }

  public async softDelete(id: string): Promise<boolean> {
    const record = this.inMemoryStore.get(id);
    if (!record || record.archivedAt) {
      return false;
    }
    record.archivedAt = new Date().toISOString();
    this.inMemoryStore.set(id, record);
    return true;
  }
}
