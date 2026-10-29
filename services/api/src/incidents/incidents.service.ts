/**
 * Incidents Domain Service & Lifecycle State Machine
 * Traceability: Spec §6, §8.4, §9, Feature 4, Appendix B.1, Appendix Q.3 Invariants
 * Authors: Sai Krishnaa (Backend & Platform Lead)
 */

import {
  type IncidentDetail,
  type IncidentSummary,
  type CreateIncidentDto,
  type UpdateIncidentDto,
  type TransitionIncidentDto,
  type AssignIncidentDto,
  type CreateIncidentCommentDto,
  type IncidentTimelineEvent,
  type IncidentReopenRecord,
  type IncidentStatus,
  type IncidentSeverity,
  LEGAL_INCIDENT_TRANSITIONS,
  UUID_V4_REGEX,
} from '../contracts.ts';
import { IncidentsRepository } from './incidents.repository.ts';
import {
  createConflictError,
  createNotFoundError,
  createValidationError,
  createBadRequestError,
} from '../common/filters/problem-details-exception.filter.ts';
import { AuditService } from '../audit/audit.service.ts';

export class IncidentsService {
  private readonly repository: IncidentsRepository;
  private readonly auditService: AuditService;

  constructor(
    repository: IncidentsRepository = new IncidentsRepository(),
    auditService: AuditService = new AuditService()
  ) {
    this.repository = repository;
    this.auditService = auditService;
  }

  public async getIncidents(filter?: {
    status?: IncidentStatus;
    severity?: IncidentSeverity;
    serviceId?: string;
  }): Promise<IncidentSummary[]> {
    return this.repository.findAll(filter);
  }

  public async getIncidentById(id: string): Promise<IncidentDetail> {
    if (!UUID_V4_REGEX.test(id)) {
      throw createValidationError(
        [{ name: 'id', reason: 'Must be a valid UUID v4' }],
        `/api/v1/incidents/${id}`
      );
    }

    const incident = await this.repository.findById(id);
    if (!incident) {
      throw createNotFoundError('Incident', id, `/api/v1/incidents/${id}`);
    }

    return incident;
  }

  public async createIncident(
    dto: CreateIncidentDto,
    actor: { id?: string; name?: string } = { name: 'system' }
  ): Promise<IncidentDetail> {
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

    const created = await this.repository.create({
      ...dto,
      id: newId,
      incidentNumber,
      serviceName: 'checkout-service',
      status: dto.status || 'open',
    });

    await this.auditService.recordAuditEvent({
      eventType: 'incident.created',
      actorId: actor.id || 'system',
      actorRole: 'responder',
      targetEntity: 'incident',
      targetId: newId,
      action: 'create',
      outcome: 'success',
      metadata: {
        incidentNumber,
        title: created.title,
        severity: created.severity,
        status: created.status,
      },
    });

    return created;
  }

  /**
   * Explicit Lifecycle State Transition Machine (Spec Feature 4 & Appendix B.1)
   */
  public async transitionIncident(
    id: string,
    dto: TransitionIncidentDto,
    actor: { id?: string; name?: string } = { name: 'system' }
  ): Promise<IncidentDetail> {
    const existing = await this.getIncidentById(id);

    // 1. Optimistic Concurrency Control Invariant (Appendix Q.3)
    if (dto.version !== existing.version) {
      throw createConflictError(
        `Optimistic concurrency violation: client provided version ${dto.version}, but current database version is ${existing.version}.`,
        `/api/v1/incidents/${id}`
      );
    }

    // 2. State Machine Transition Verification (Appendix B.1)
    const allowedTransitions = LEGAL_INCIDENT_TRANSITIONS[existing.status] || [];
    if (!allowedTransitions.includes(dto.toStatus)) {
      throw createBadRequestError(
        `Illegal state transition from '${existing.status}' to '${dto.toStatus}'. Allowed transitions: [${allowedTransitions.join(', ')}]`,
        `/api/v1/incidents/${id}/transition`
      );
    }

    // 3. Resolution Constraints: resolution to 'resolved' requires resolutionSummary
    if (dto.toStatus === 'resolved') {
      if (!dto.resolutionSummary || dto.resolutionSummary.trim().length === 0) {
        throw createBadRequestError(
          'Transition to resolved requires a non-empty resolutionSummary',
          `/api/v1/incidents/${id}/transition`
        );
      }
      if (existing.status === 'open' && (!dto.reason || dto.reason.trim().length === 0)) {
        throw createBadRequestError(
          'Direct transition from open to resolved requires a reason code',
          `/api/v1/incidents/${id}/transition`
        );
      }
    }

    // 4. Reopen Constraints: resolved -> open requires reason and records history
    const isReopen = existing.status === 'resolved' && dto.toStatus === 'open';
    if (isReopen) {
      if (!dto.reason || dto.reason.trim().length === 0) {
        throw createBadRequestError(
          'Reopening a resolved incident requires an explicit justification reason',
          `/api/v1/incidents/${id}/transition`
        );
      }
    }

    const crypto = await import('node:crypto');
    const now = new Date().toISOString();

    const updated: IncidentDetail = {
      ...existing,
      status: dto.toStatus,
      resolutionSummary: dto.resolutionSummary || existing.resolutionSummary,
      resolvedAt: dto.toStatus === 'resolved' ? now : isReopen ? undefined : existing.resolvedAt,
      version: existing.version + 1,
      updatedAt: now,
    };

    const saved = await this.repository.update(id, updated);

    // Record reopen history if applicable
    if (isReopen) {
      const reopenRecord: IncidentReopenRecord = {
        id: crypto.randomUUID(),
        incidentId: id,
        reopenedBy: actor.name || 'system',
        reason: dto.reason || '',
        createdAt: now,
      };
      this.repository.recordReopen(reopenRecord);
    }

    // Record timeline event
    const eventType = isReopen ? 'reopen' : 'status_change';
    const timelineEvent: IncidentTimelineEvent = {
      id: crypto.randomUUID(),
      incidentId: id,
      type: eventType,
      actor: actor.name || 'system',
      actorId: actor.id,
      description: isReopen
        ? `Incident reopened: ${dto.reason}`
        : `Status changed from '${existing.status}' to '${dto.toStatus}'${
            dto.resolutionSummary ? ` - Resolution: ${dto.resolutionSummary}` : ''
          }`,
      metadata: {
        fromStatus: existing.status,
        toStatus: dto.toStatus,
        reason: dto.reason,
      },
      createdAt: now,
    };
    this.repository.addTimelineEvent(timelineEvent);

    // Emit audit event
    await this.auditService.recordAuditEvent({
      eventType: isReopen ? 'incident.reopened' : 'incident.transitioned',
      actorId: actor.id || 'system',
      actorRole: 'responder',
      targetEntity: 'incident',
      targetId: id,
      action: isReopen ? 'reopen' : 'transition',
      outcome: 'success',
      metadata: {
        fromStatus: existing.status,
        toStatus: dto.toStatus,
        reason: dto.reason,
        version: saved.version,
      },
    });

    return saved;
  }

  /**
   * Incident Assignment Workflow
   */
  public async assignIncident(
    id: string,
    dto: AssignIncidentDto,
    actor: { id?: string; name?: string } = { name: 'system' }
  ): Promise<IncidentDetail> {
    const existing = await this.getIncidentById(id);

    if (dto.version !== existing.version) {
      throw createConflictError(
        `Optimistic concurrency violation: client provided version ${dto.version}, but current database version is ${existing.version}.`,
        `/api/v1/incidents/${id}/assign`
      );
    }

    const crypto = await import('node:crypto');
    const now = new Date().toISOString();

    const updated: IncidentDetail = {
      ...existing,
      assigneeId: dto.assigneeId,
      assigneeName: dto.assigneeName || 'Assigned Responder',
      version: existing.version + 1,
      updatedAt: now,
    };

    const saved = await this.repository.update(id, updated);

    // Timeline event
    this.repository.addTimelineEvent({
      id: crypto.randomUUID(),
      incidentId: id,
      type: 'assignment',
      actor: actor.name || 'system',
      actorId: actor.id,
      description: `Incident assigned to ${updated.assigneeName}`,
      metadata: { assigneeId: dto.assigneeId, assigneeName: updated.assigneeName },
      createdAt: now,
    });

    // Audit event
    await this.auditService.recordAuditEvent({
      eventType: 'incident.assigned',
      actorId: actor.id || 'system',
      actorRole: 'responder',
      targetEntity: 'incident',
      targetId: id,
      action: 'assign',
      outcome: 'success',
      metadata: {
        assigneeId: dto.assigneeId,
        assigneeName: updated.assigneeName,
        version: saved.version,
      },
    });

    return saved;
  }

  /**
   * Append Responders Comment to Incident Timeline
   */
  public async addComment(
    id: string,
    dto: CreateIncidentCommentDto,
    actor: { id?: string; name?: string } = { name: 'system' }
  ): Promise<IncidentTimelineEvent> {
    if (!dto.comment || dto.comment.trim().length === 0) {
      throw createValidationError(
        [{ name: 'comment', reason: 'Comment cannot be empty' }],
        `/api/v1/incidents/${id}/comments`
      );
    }

    await this.getIncidentById(id);

    const crypto = await import('node:crypto');
    const now = new Date().toISOString();

    const event: IncidentTimelineEvent = {
      id: crypto.randomUUID(),
      incidentId: id,
      type: 'comment',
      actor: actor.name || 'system',
      actorId: actor.id,
      description: dto.comment,
      metadata: { comment: dto.comment },
      createdAt: now,
    };

    this.repository.addTimelineEvent(event);

    await this.auditService.recordAuditEvent({
      eventType: 'incident.comment_added',
      actorId: actor.id || 'system',
      actorRole: 'responder',
      targetEntity: 'incident',
      targetId: id,
      action: 'comment',
      outcome: 'success',
      metadata: {
        commentLength: dto.comment.length,
      },
    });

    return event;
  }

  public async getTimelineEvents(id: string): Promise<IncidentTimelineEvent[]> {
    await this.getIncidentById(id);
    return this.repository.getTimelineEvents(id);
  }

  public async getReopenHistory(id: string): Promise<IncidentReopenRecord[]> {
    await this.getIncidentById(id);
    return this.repository.getReopenHistory(id);
  }

  /**
   * General Incident Update (Guards against arbitrary status jumping)
   */
  public async updateIncident(
    id: string,
    dto: UpdateIncidentDto,
    actor: { id?: string; name?: string } = { name: 'system' }
  ): Promise<IncidentDetail> {
    const existing = await this.getIncidentById(id);

    // Status modifications MUST use transitionIncident
    if (dto.status && dto.status !== existing.status) {
      throw createBadRequestError(
        "Arbitrary status modifications via PATCH are disallowed. Use POST /api/v1/incidents/:id/transition to execute legal state machine transitions (Spec Feature 4).",
        `/api/v1/incidents/${id}`
      );
    }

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
      summary: dto.summary ?? existing.summary,
      rootCauseHypothesis: dto.rootCauseHypothesis ?? existing.rootCauseHypothesis,
      version: existing.version + 1,
      updatedAt: new Date().toISOString(),
    };

    const saved = await this.repository.update(id, updated);

    await this.auditService.recordAuditEvent({
      eventType: 'incident.updated',
      actorId: actor.id || 'system',
      actorRole: 'responder',
      targetEntity: 'incident',
      targetId: id,
      action: 'update',
      outcome: 'success',
      metadata: {
        version: saved.version,
      },
    });

    return saved;
  }

  public async archiveIncident(
    id: string,
    actor: { id?: string; name?: string } = { name: 'system' }
  ): Promise<{ status: string; success: boolean }> {
    const existing = await this.getIncidentById(id);
    await this.repository.softDelete(id);

    await this.auditService.recordAuditEvent({
      eventType: 'incident.archived',
      actorId: actor.id || 'system',
      actorRole: 'admin',
      targetEntity: 'incident',
      targetId: id,
      action: 'archive',
      outcome: 'success',
      metadata: {
        incidentNumber: existing.incidentNumber,
      },
    });

    return { status: 'archived', success: true };
  }
}
