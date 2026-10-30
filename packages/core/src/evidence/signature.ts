/**
 * SentinelOps Error-Signature Normalization & Grouping Engine
 * Authors: Sai Krishnaa (Backend & Infrastructure Lead)
 * Traceability: Spec Appendix F.2
 */

import crypto from 'node:crypto';
import type { LogEntry, GroupedErrorEvidence } from '../../../contracts/src/evidence.ts';

const UUID_PATTERN = /[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/gi;
const HEX_PATTERN = /0x[0-9a-f]+|\b[0-9a-f]{8,}\b/gi;
const ISO_TS_PATTERN = /\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d+)?Z?/gi;
const EPOCH_TS_PATTERN = /\b1[6789]\d{8,11}\b/g;
const IP_PATTERN = /\b(?:\d{1,3}\.){3}\d{1,3}(?::\d+)?\b/g;
const FILE_PATH_PATTERN = /(?:[A-Za-z]:)?(?:[\\/][\w.-]+)+:\d+/g;
const QUOTED_STR_PATTERN = /"[^"]*"|'[^']*'/g;
const NUMBER_PATTERN = /\b\d+(?:ms|s|m|h|px|kb|mb|gb)?\b/gi;

/**
 * Normalizes an error message by stripping dynamic values (Appendix F.2).
 */
export function normalizeErrorMessage(rawMessage: string): string {
  if (!rawMessage) return '';

  let normalized = rawMessage;

  // 1. Replace UUIDs
  normalized = normalized.replace(UUID_PATTERN, '[UUID]');

  // 2. Replace timestamps (ISO and epoch)
  normalized = normalized.replace(ISO_TS_PATTERN, '[TIMESTAMP]');
  normalized = normalized.replace(EPOCH_TS_PATTERN, '[TIMESTAMP]');

  // 3. Replace IP addresses (and ports)
  normalized = normalized.replace(IP_PATTERN, '[IP]');

  // 4. Replace file paths with line numbers
  normalized = normalized.replace(FILE_PATH_PATTERN, '[PATH]');

  // 5. Replace quoted strings
  normalized = normalized.replace(QUOTED_STR_PATTERN, '[STR]');

  // 6. Replace hex identifiers
  normalized = normalized.replace(HEX_PATTERN, '[HEX]');

  // 7. Replace standalone numbers
  normalized = normalized.replace(NUMBER_PATTERN, '[NUM]');

  // 8. Collapse whitespace and trim
  normalized = normalized.replace(/\s+/g, ' ').trim();

  // 9. Truncate to 200 characters max
  if (normalized.length > 200) {
    normalized = normalized.slice(0, 200);
  }

  return normalized;
}

/**
 * Computes a 12-character SHA-1 error signature from normalized errorType and message (Appendix F.2).
 */
export function generateErrorSignature(errorType: string, rawMessage: string): string {
  const normalizedType = (errorType || 'UnknownError').toLowerCase().trim();
  const normalizedMsg = normalizeErrorMessage(rawMessage);
  const composite = `${normalizedType}|${normalizedMsg}`;

  return crypto.createHash('sha1').update(composite).digest('hex').slice(0, 12);
}

export const computeErrorSignature = generateErrorSignature;

/**
 * Groups log entries by service + signature and deduplicates repeated errors (Appendix F.2).
 */
export function groupErrorsBySignature(logs: LogEntry[]): GroupedErrorEvidence[] {
  const groups = new Map<string, GroupedErrorEvidence>();

  for (const log of logs) {
    if (log.level !== 'error' && log.level !== 'warn') {
      continue;
    }

    const errorType = log.errorType || (log.message.includes(':') ? log.message.split(':')[0].trim() : 'Error');
    const signature = log.signature || generateErrorSignature(errorType, log.message);
    const normalizedMessage = normalizeErrorMessage(log.message);
    const key = `${log.service}:${signature}`;

    const existing = groups.get(key);
    if (existing) {
      existing.count += 1;
      if (new Date(log.timestamp) < new Date(existing.firstSeen)) {
        existing.firstSeen = log.timestamp;
      }
      if (new Date(log.timestamp) > new Date(existing.lastSeen)) {
        existing.lastSeen = log.timestamp;
      }
    } else {
      groups.set(key, {
        signature,
        errorType,
        normalizedMessage,
        service: log.service,
        count: 1,
        firstSeen: log.timestamp,
        lastSeen: log.timestamp,
        sampleLogId: log.id,
      });
    }
  }

  return Array.from(groups.values());
}

export function groupLogsBySignature(logs: any[]) {
  const normalizedLogs: LogEntry[] = logs.map((l, index) => ({
    id: l.id || `log-${index}`,
    timestamp: l.timestamp || new Date().toISOString(),
    service: l.service || 'unknown',
    environment: l.environment || 'production',
    level: l.level || 'error',
    message: l.message || '',
    errorType: l.errorType,
    signature: l.signature,
  }));

  const grouped = groupErrorsBySignature(normalizedLogs);

  return grouped.map((g) => ({
    ...g,
    sampleMessages: logs
      .filter((l) => (l.errorType === g.errorType || (l.message && l.message.includes(g.errorType))))
      .map((l) => l.message),
  }));
}
