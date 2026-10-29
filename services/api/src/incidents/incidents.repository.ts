/**
 * Incidents Authoritative Repository
 * Traceability: Spec §6, §8, §9, Feature 4, Appendix B.1, Appendix Q.3 Invariants
 * Authors: Sai Krishnaa (Backend & Platform Lead)
 */

import {
  type IncidentDetail,
  type IncidentSummary,
  type CreateIncidentDto,
  type IncidentStatus,
  type IncidentSeverity,
  type IncidentTimelineEvent,
  type IncidentReopenRecord,
} from '../contracts.ts';

export class IncidentsRepository {
  private inMemoryStore: Map<string, IncidentDetail> = new Map();
  private timelineEventsStore: Map<string, IncidentTimelineEvent[]> = new Map();
  private reopenHistoryStore: Map<string, IncidentReopenRecord[]> = new Map();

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

    // Initial timeline event for the fixture incident
    this.timelineEventsStore.set(defaultIncident.id, [
      {
        id: 'e1a1b2c3-d4e5-4f6a-8b9c-0d1e2f3a4b01',
        incidentId: defaultIncident.id,
        type: 'status_change',
        actor: 'Telemetry Ingestion Agent',
        description: 'Incident detected from Prometheus alert high_http_500_rate and transitioned to investigating',
        metadata: { fromStatus: 'open', toStatus: 'investigating' },
        createdAt: '2026-10-28T12:05:00.000Z',
      },
    ]);
  }

  public async findAll(filter?: {
    status?: IncidentStatus;
    severity?: IncidentSeverity;
    serviceId?: string;
  }): Promise<IncidentSummary[]> {
    const list: IncidentSummary[] = [];

    for (const incident of this.inMemoryStore.values()) {
      if (!incident.archivedAt) {
        if (filter?.status && incident.status !== filter.status) continue;
        if (filter?.severity && incident.severity !== filter.severity) continue;
        if (filter?.serviceId && incident.serviceId !== filter.serviceId) continue;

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
          assigneeId: incident.assigneeId,
          assigneeName: incident.assigneeName,
          detectedAt: incident.detectedAt,
          updatedAt: incident.updatedAt,
          createdAt: incident.createdAt,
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

  public async create(
    dto: CreateIncidentDto & { id: string; incidentNumber: string; serviceName: string }
  ): Promise<IncidentDetail> {
    const now = new Date().toISOString();
    const newIncident: IncidentDetail = {
      id: dto.id,
      incidentNumber: dto.incidentNumber,
      title: dto.title,
      severity: dto.severity,
      status: dto.status || 'open',
      environment: dto.environment,
      serviceId: dto.serviceId,
      serviceName: dto.serviceName,
      summary: dto.summary,
      affectedComponents: [dto.serviceName],
      evidenceIds: [],
      version: 1,
      isFixture: dto.isFixture ?? true,
      detectedAt: now,
      createdAt: now,
      updatedAt: now,
    };

    this.inMemoryStore.set(newIncident.id, newIncident);

    // Initial timeline event
    this.addTimelineEvent({
      id: (await import('node:crypto')).randomUUID(),
      incidentId: newIncident.id,
      type: 'status_change',
      actor: 'System',
      description: `Incident created with status '${newIncident.status}'`,
      metadata: { toStatus: newIncident.status },
      createdAt: now,
    });

    return { ...newIncident };
  }

  public async update(id: string, updatedRecord: IncidentDetail): Promise<IncidentDetail> {
    this.inMemoryStore.set(id, updatedRecord);
    return { ...updatedRecord };
  }

  public async softDelete(id: string): Promise<boolean> {
    const record = this.inMemoryStore.get(id);
    if (!record) {
      return false;
    }
    record.archivedAt = new Date().toISOString();
    return true;
  }

  public addTimelineEvent(event: IncidentTimelineEvent): void {
    const events = this.timelineEventsStore.get(event.incidentId) || [];
    events.push(event);
    this.timelineEventsStore.set(event.incidentId, events);
  }

  public getTimelineEvents(incidentId: string): IncidentTimelineEvent[] {
    return [...(this.timelineEventsStore.get(incidentId) || [])];
  }

  public recordReopen(reopen: IncidentReopenRecord): void {
    const reopens = this.reopenHistoryStore.get(reopen.incidentId) || [];
    reopens.push(reopen);
    this.reopenHistoryStore.set(reopen.incidentId, reopens);
  }

  public getReopenHistory(incidentId: string): IncidentReopenRecord[] {
    return [...(this.reopenHistoryStore.get(incidentId) || [])];
  }
}
