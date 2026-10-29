/**
 * Standard API Error Contract for SentinelOps
 * Traceability: Spec §9, Appendix Q.3, RFC 7807
 */

export type ApiErrorCode =
  | 'VALIDATION_FAILED'
  | 'RESOURCE_NOT_FOUND'
  | 'VERSION_CONFLICT'
  | 'UNAUTHORIZED'
  | 'FORBIDDEN'
  | 'RATE_LIMIT_EXCEEDED'
  | 'SERVICE_UNAVAILABLE'
  | 'SIMULATION_ONLY_RESTRICTION'
  | 'INTERNAL_SERVER_ERROR';

export interface FieldValidationError {
  field: string;
  message: string;
  code?: string;
}

export interface ApiErrorResponse {
  statusCode?: number;
  error?: string;
  code?: ApiErrorCode;
  message?: string;
  timestamp?: string; // ISO-8601 UTC
  path?: string;
  correlationId?: string; // UUID v4
  details?: FieldValidationError[];
  // RFC 7807 Problem Details fields
  status?: number;
  title?: string;
  detail?: string;
  type?: string;
  instance?: string;
  invalidParams?: Array<{ name: string; reason: string }>;
}
