/**
 * Incident Entity & DTO Contracts
 * Traceability: Spec §6, §8, §9, Appendix Q.3 Invariants
 */

export type IncidentSeverity = 'critical' | 'high' | 'medium' | 'low';

export type IncidentStatus = 'investigating' | 'identified' | 'mitigating' | 'resolved';

export type EnvironmentName = 'production' | 'staging' | 'development';

export interface ServiceSummary {
  id: string; // UUID v4
  name: string; // lowercase slug (e.g. 'checkout', 'inventory')
  tier: 'tier-1' | 'tier-2' | 'tier-3';
  repositoryUrl?: string;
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
  resolvedAt?: string; // ISO-8601 UTC
  archivedAt?: string; // ISO-8601 UTC (soft-delete / archive only)
}

export interface CreateIncidentDto {
  title: string;
  severity: IncidentSeverity;
  environment: EnvironmentName;
  serviceId: string;
  summary: string;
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
