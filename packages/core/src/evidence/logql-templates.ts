/**
 * SentinelOps Allowlisted Bounded LogQL Query Templates
 * Authors: Sai Krishnaa (Backend & Infrastructure Lead)
 * Traceability: Spec Appendix E.4
 */

import type { BoundedLogQuery } from '../../../contracts/src/evidence.ts';

const SERVICE_NAME_REGEX = /^[a-z0-9-_]{2,64}$/i;
const VALID_ENVIRONMENTS = new Set(['production', 'staging', 'development']);
const MAX_TEXT_FILTER_LENGTH = 100;
export const TELEMETRY_MAX_RANGE_MINUTES = 60;
export const TELEMETRY_MAX_ROWS = 500;

/**
 * Escapes characters for LogQL line filters to prevent injection attacks (Appendix E.4).
 */
export function escapeLogQlFilter(filter: string): string {
  return filter
    .replace(/\\/g, '\\\\')
    .replace(/"/g, '\\"')
    .replace(/[[\]()+?*.]/g, '\\$&')
    .replace(/\n/g, ' ')
    .replace(/\r/g, '')
    .slice(0, MAX_TEXT_FILTER_LENGTH);
}

export const escapeLogqlText = escapeLogQlFilter;

/**
 * Validates log query parameters and constructs a fixed, bounded LogQL query (Appendix E.4).
 */
export function buildBoundedLogQl(query: BoundedLogQuery): {
  query: string;
  logQl: string;
  limit: number;
  timeRangeMinutes: number;
  textFilterApplied?: string;
} {
  if (!query.service || !SERVICE_NAME_REGEX.test(query.service)) {
    throw new Error(`[LogQL Validation Error] Invalid service identifier: "${query.service}"`);
  }

  if (!VALID_ENVIRONMENTS.has(query.environment)) {
    throw new Error(`[LogQL Validation Error] Invalid environment: "${query.environment}"`);
  }

  const cleanService = query.service.trim().toLowerCase();
  const cleanEnv = query.environment.trim().toLowerCase();
  const levelFilter = query.level
    ? `${query.level.toLowerCase()}|${query.level.toUpperCase()}`
    : 'error|ERROR|warn|WARN';

  // Base fixed LogQL structure (Appendix E.4) with both app/service and env/environment for full collector compatibility
  let logQl = `{service="${cleanService}",app="${cleanService}",environment="${cleanEnv}",env="${cleanEnv}"} | json | level=~"${levelFilter}"`;

  let textFilterApplied: string | undefined;
  if (query.textFilter && query.textFilter.trim().length > 0) {
    textFilterApplied = escapeLogQlFilter(query.textFilter.trim());
    logQl += ` |= "${textFilterApplied}"`;
  }

  // Calculate range bounds
  const start = query.startTime ? new Date(query.startTime).getTime() : Date.now() - 30 * 60 * 1000;
  const end = query.endTime ? new Date(query.endTime).getTime() : Date.now();
  const timeRangeMinutes = Math.min(
    TELEMETRY_MAX_RANGE_MINUTES,
    Math.max(1, Math.round((end - start) / (1000 * 60)))
  );

  const limit = Math.min(TELEMETRY_MAX_ROWS, Math.max(1, query.limit || 100));

  return {
    query: logQl,
    logQl,
    limit,
    timeRangeMinutes,
    textFilterApplied,
  };
}

export const buildLogqlQuery = buildBoundedLogQl;
