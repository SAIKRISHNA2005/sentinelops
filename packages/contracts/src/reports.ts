/**
 * Incident Report Generation, Export & Pagination Contracts
 * Traceability: Spec Section 6 Feature 10, Appendix K, Appendix N.9
 * Authors: Sai Krishnaa (Backend & Infrastructure Lead), Shylesh Kumar (Frontend Lead)
 */

export type ReportStatus = 'draft' | 'final' | 'archived';

export type RootCauseStatus = 'confirmed' | 'likely' | 'undetermined';

export type ReportExportFormat = 'json' | 'md' | 'markdown';

export interface ReportIncidentSummary {
  number: string;
  title: string;
  severity: string;
  status: string;
  service: string;
  environment: string;
  createdAt: string;
  resolvedAt?: string;
}

export interface ReportDetectionInfo {
  source: string;
  ruleName: string;
}

export interface ReportTimelineEntry {
  at: string;
  type: string;
  source: string;
  ref: string;
  summary: string;
}

export interface ReportHypothesis {
  title: string;
  confidence: number;
  confidenceLabel: string;
  evidenceIds: string[];
  counterEvidenceIds: string[];
  nextChecks: string[];
}

export interface ReportDiagnostic {
  tool: string;
  at: string;
  outcome: 'ok' | 'unavailable' | 'error';
}

export interface ReportAction {
  proposalId: string;
  type: string;
  status: string;
  approvedBy: string;
  executedAt: string;
  mode: string;
  outcome: string;
}

export interface ReportVerification {
  result: 'IMPROVED' | 'NOT_IMPROVED' | 'UNKNOWN';
  pre: Record<string, unknown>;
  post: Record<string, unknown>;
  thresholds: Record<string, unknown>;
}

export interface ReportRunbookRef {
  id: string;
  version: number;
  section: string;
}

export interface ReportProviderMetadata {
  used: string;
  model: string;
  fallbackPath: string[];
  aiStatus: 'succeeded' | 'failed' | 'fallback' | 'skipped';
}

/**
 * Authoritative Canonical Report Data Structure (Appendix K)
 */
export interface IncidentReportData {
  incident: ReportIncidentSummary;
  synthetic: boolean;
  executiveSummary: string;
  impact: string;
  detection: ReportDetectionInfo;
  timeline: ReportTimelineEntry[];
  hypotheses: ReportHypothesis[];
  diagnostics: ReportDiagnostic[];
  actions: ReportAction[];
  verification: ReportVerification[];
  rootCauseStatus: RootCauseStatus;
  resolution: string;
  followUps: string[];
  limitations: string[];
  runbooks: ReportRunbookRef[];
  provider: ReportProviderMetadata;
}

/**
 * Report Record stored in PostgreSQL database
 */
export interface ReportRecord {
  id: string;
  incidentId: string;
  version: number;
  status: ReportStatus;
  title: string;
  executiveSummary: string;
  impact: string;
  rootCauseStatus: RootCauseStatus;
  resolution: string;
  followUps: string[];
  limitations: string[];
  generatedJson: IncidentReportData;
  narrativeMarkdown: string;
  createdBy: string;
  updatedBy?: string;
  createdAt: string;
  updatedAt: string;
}

/**
 * DTO for editing a report's narrative and user-modifiable fields.
 * Server-side invariant: Authoritative facts (incident facts, timeline, evidence IDs, actions, verification)
 * are immutable and cannot be altered via report edit.
 */
export interface UpdateReportNarrativeDto {
  version: number; // Required optimistic locking version
  narrativeMarkdown?: string;
  executiveSummary?: string;
  impact?: string;
  resolution?: string;
  followUps?: string[];
  limitations?: string[];
  rootCauseStatus?: RootCauseStatus;
  status?: ReportStatus;
}

/**
 * Pagination Query Parameters
 */
export interface PaginationParams {
  page?: number;
  limit?: number;
  offset?: number;
}

/**
 * Standard Pagination Metadata
 */
export interface PaginationMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
  hasNext: boolean;
  hasPrev: boolean;
}

/**
 * Standard Paginated Response Wrapper
 */
export interface PaginatedResponse<T> {
  data: T[];
  pagination: PaginationMeta;
}

/**
 * Evidence Download Package Response
 */
export interface EvidenceDownloadPackage {
  evidenceId: string;
  incidentId: string;
  service: string;
  environment: string;
  timestamp: string;
  format: 'json' | 'raw';
  sanitized: boolean;
  checksum: string;
  payload: Record<string, unknown> | string;
}

