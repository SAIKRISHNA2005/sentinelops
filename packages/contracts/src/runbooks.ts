/**
 * Runbook & Operational Knowledge Contracts (Spec Feature 7, Feature 11, Appendix J)
 */

export type RunbookStatus = 'draft' | 'published' | 'archived';

export type RunbookCategory =
  | 'incident_response'
  | 'database'
  | 'networking'
  | 'deployment'
  | 'performance'
  | 'queue'
  | 'general';

export interface RunbookSections {
  symptoms: string[];
  diagnostics: string[];
  mitigation: string[];
  rollback: string[];
  escalation: string[];
}

export interface RunbookVersion {
  id: string; // UUID v4
  runbookId: string;
  version: number;
  title: string;
  content: string;
  sections: RunbookSections;
  errorSignature?: string;
  createdBy: string;
  createdAt: string; // ISO-8601 UTC
}

export interface Runbook {
  id: string; // UUID v4
  title: string;
  slug: string;
  serviceId?: string;
  serviceName?: string;
  status: RunbookStatus;
  category: RunbookCategory;
  currentVersion: number;
  errorSignature?: string;
  currentContent?: string;
  sections?: RunbookSections;
  createdAt: string; // ISO-8601 UTC
  updatedAt: string; // ISO-8601 UTC
  archivedAt?: string | null;
}

export interface CreateRunbookDto {
  title: string;
  slug?: string;
  serviceId?: string;
  serviceName?: string;
  category?: RunbookCategory;
  errorSignature?: string;
  content: string;
  sections: RunbookSections;
}

export interface UpdateRunbookDto {
  title?: string;
  category?: RunbookCategory;
  errorSignature?: string;
  content: string;
  sections: RunbookSections;
}

export interface RunbookSearchQueryDto {
  q: string;
  serviceId?: string;
  category?: RunbookCategory;
  limit?: number;
  includeArchived?: boolean;
}

export interface RunbookSearchResult {
  runbookId: string;
  version: number;
  title: string;
  slug: string;
  category: RunbookCategory;
  errorSignature?: string;
  headline: string;
  rank: number;
  relevantSection: 'symptoms' | 'diagnostics' | 'mitigation' | 'rollback' | 'escalation' | 'general';
}

export interface SimilarIncidentRecord {
  id: string;
  incidentNumber: string; // INC-\d{4}
  title: string;
  serviceName: string;
  severity: string;
  status: string;
  errorSignature: string;
  priorResolution: string;
  resolutionWorked: boolean;
  resolvedAt: string;
  similarityScore: number;
  disclaimer: string;
}

export interface SimilarIncidentsQueryDto {
  incidentId: string;
  errorSignature?: string;
  serviceName?: string;
  limit?: number;
}

