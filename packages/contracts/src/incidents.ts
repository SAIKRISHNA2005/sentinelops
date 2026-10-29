/**
 * Incident & Service Entity, DTO & Lifecycle Contracts
 * Traceability: Spec §6, §8, §9, Feature 4, Appendix B.1, Appendix Q.3 Invariants
 * Authors: Sai Krishnaa (Backend & Platform Lead), Shylesh Kumar (Frontend & Product Lead)
 */

export type IncidentSeverity = 'critical' | 'high' | 'medium' | 'low';

export type IncidentStatus =
  | 'open'
  | 'acknowledged'
  | 'investigating'
  | 'identified'
  | 'mitigating'
  | 'resolved';

export type EnvironmentName = 'production' | 'staging' | 'development';

export type ServiceTier = 'tier-1' | 'tier-2' | 'tier-3';

export const LEGAL_INCIDENT_TRANSITIONS: Record<IncidentStatus, readonly IncidentStatus[]> = {
  open: ['acknowledged', 'investigating', 'resolved'],
  acknowledged: ['investigating', 'mitigating', 'resolved'],
  investigating: ['identified', 'mitigating', 'resolved'],
  identified: ['mitigating', 'resolved'],
  mitigating: ['resolved'],
  resolved: ['open'], // Reopen transition
};

export interface ServiceSummary {
  id: string; // UUID v4
  name: string; // lowercase slug (e.g. 'checkout', 'inventory')
  tier: ServiceTier;
  environment?: EnvironmentName;
  repositoryUrl?: string;
  repositoryName?: string;
  description?: string;
  dependencies?: string[];
  version?: number;
  createdAt?: string; // ISO-8601 UTC
  updatedAt?: string; // ISO-8601 UTC
  archivedAt?: string; // ISO-8601 UTC (soft-delete / archive only)
}

export interface ServiceDetail extends ServiceSummary {
  tier: ServiceTier;
  environment: EnvironmentName;
  version: number;
  dependencies: string[];
  activeIncidentCount?: number;
  createdAt: string;
  updatedAt: string;
}

export interface CreateServiceDto {
  name: string;
  tier: ServiceTier;
  environment?: EnvironmentName;
  repositoryUrl?: string;
  repositoryName?: string;
  description?: string;
  dependencies?: string[];
}

export interface UpdateServiceDto {
  tier?: ServiceTier;
  environment?: EnvironmentName;
  repositoryUrl?: string;
  repositoryName?: string;
  description?: string;
  dependencies?: string[];
  version: number; // Optimistic locking
}

export interface IncidentSummary {
  id: string; // UUID v4
  incidentNumber: string; // Must match /^INC-\d{4}$/
  title: string;
  severity: IncidentSeverity;
  status: IncidentStatus;
  environment: EnvironmentName;
  serviceId?: string;
  serviceName?: string;
  version?: number; // Optimistic locking version
  isFixture: boolean; // Truthful fixture flag
  assigneeId?: string;
  assigneeName?: string;
  detectedAt?: string; // ISO-8601 UTC
  updatedAt?: string; // ISO-8601 UTC
  createdAt?: string; // ISO-8601 UTC
}

export interface IncidentDetail extends IncidentSummary {
  version: number; // Required on detail for optimistic locking
  updatedAt: string;
  summary: string;
  description?: string;
  rootCauseHypothesis?: string;
  affectedComponents: string[];
  evidenceIds: string[]; // UUID references
  evidence?: Array<{ type: string; name: string; value: string }>;
  remediationPlanId?: string;
  assigneeId?: string;
  assigneeName?: string;
  resolutionSummary?: string;
  resolvedAt?: string; // ISO-8601 UTC
  archivedAt?: string; // ISO-8601 UTC (soft-delete / archive only)
}

export interface CreateIncidentDto {
  title: string;
  severity: IncidentSeverity;
  environment: EnvironmentName;
  serviceId: string;
  summary: string;
  status?: IncidentStatus;
  isFixture?: boolean;
}

export interface UpdateIncidentDto {
  title?: string;
  severity?: IncidentSeverity;
  status?: IncidentStatus;
  summary?: string;
  rootCauseHypothesis?: string;
  version: number; // Optimistic locking: required on updates
}

export interface TransitionIncidentDto {
  toStatus: IncidentStatus;
  reason?: string;
  resolutionSummary?: string;
  version: number; // Required for optimistic concurrency check
}

export interface AssignIncidentDto {
  assigneeId: string;
  assigneeName?: string;
  version: number; // Optimistic locking
}

export type IncidentTimelineEventType =
  | 'status_change'
  | 'assignment'
  | 'comment'
  | 'remediation'
  | 'investigation'
  | 'reopen'
  | 'alert'
  | 'deployment';

export interface IncidentTimelineEvent {
  id: string; // UUID v4
  incidentId: string;
  type: IncidentTimelineEventType;
  actor: string;
  actorId?: string;
  description: string;
  metadata?: Record<string, unknown>;
  createdAt: string; // ISO-8601 UTC
}

export interface CreateIncidentCommentDto {
  comment: string;
}

export interface IncidentReopenRecord {
  id: string; // UUID v4
  incidentId: string;
  reopenedBy: string;
  reason: string;
  createdAt: string; // ISO-8601 UTC
}
