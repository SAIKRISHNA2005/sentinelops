/**
 * @sentinelops/contracts Entry Point
 */

export * from './api-error.ts';
export * from './health.ts';
export * from './incidents.ts';
export * from './scenarios.ts';
export * from './jobs.ts';
export * from './telemetry.ts';
export * from './audit.ts';
export * from './auth.ts';
export * from './permissions.ts';

// Regex constants for invariant validation (Appendix Q.3)
export const INCIDENT_NUMBER_REGEX = /^INC-\d{4}$/;
export const UUID_V4_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
export const ISO_8601_UTC_REGEX = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{3})?Z$/;
