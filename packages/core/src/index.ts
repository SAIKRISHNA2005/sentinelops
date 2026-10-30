/**
 * SentinelOps Core Domain Utilities & Invariant Assertions
 * Traceability: Spec §4.3, Appendix Q.3
 */

export const UUID_V4_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
export const INCIDENT_NUMBER_REGEX = /^INC-\d{4}$/;
export const ISO_8601_UTC_REGEX = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{3})?Z$/;

/**
 * Asserts that an identifier is a valid UUID v4 (Appendix Q.3).
 */
export function assertUuidV4(value: string, fieldName = 'id'): void {
  if (!UUID_V4_REGEX.test(value)) {
    throw new Error(`[Invariant Violation] ${fieldName} must be a valid UUID v4: received "${value}"`);
  }
}

/**
 * Asserts that an incident number adheres to the INC-\\d{4} format (Appendix Q.3).
 */
export function assertIncidentNumber(value: string): void {
  if (!INCIDENT_NUMBER_REGEX.test(value)) {
    throw new Error(`[Invariant Violation] incident_number must match INC-\\d{4} format: received "${value}"`);
  }
}

/**
 * Asserts that a timestamp is ISO-8601 UTC with 'Z' suffix (Appendix Q.3).
 */
export function assertIso8601Utc(value: string, fieldName = 'timestamp'): void {
  if (!ISO_8601_UTC_REGEX.test(value)) {
    throw new Error(`[Invariant Violation] ${fieldName} must be ISO-8601 UTC with 'Z' suffix: received "${value}"`);
  }
}

/**
 * Creates an RFC 7807 compliant problem details object.
 */
export function createProblemDetails(
  status: number,
  title: string,
  detail: string,
  type = 'about:blank',
  extensions: Record<string, unknown> = {}
) {
  return {
    type,
    title,
    status,
    detail,
    timestamp: new Date().toISOString(),
    ...extensions,
  };
}

/**
 * Delay execution for a specified number of milliseconds.
 */
export function delay(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

// Evidence Correlation, Normalization, Query Templates & Diagnostics Exports
export * from './evidence/signature.ts';
export * from './evidence/scoring.ts';
export * from './evidence/promql-templates.ts';
export * from './evidence/logql-templates.ts';
export * from './evidence/diagnostics.ts';
