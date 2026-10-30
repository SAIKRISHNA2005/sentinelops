/**
 * SentinelOps Explainable Correlation Scoring Engine
 * Authors: Sai Krishnaa (Backend & Infrastructure Lead)
 * Traceability: Spec Appendix F.3, §14
 */

import type { ScoreComponents } from '../../../contracts/src/evidence.ts';

export const DEPLOYMENT_PROXIMITY_CORRELATION_NOTICE =
  'Correlation only: Temporal proximity does NOT prove causal responsibility.';

export interface ScoringInput {
  eventTimestamp: string | Date;
  incidentStartTimestamp: string | Date;
  eventService: string;
  incidentService: string;
  serviceTopology?: {
    directDependencies?: string[];
    secondDegreeDependencies?: string[];
  };
  severity: 'fatal' | 'error' | 'high' | 'warn' | 'medium' | 'info' | 'low';
  isSignatureNovel?: boolean;
}

/**
 * Computes an explainable correlation score (0.0 to 1.0) with component breakdown (Appendix F.3).
 * score = 0.40 * timeProximity + 0.25 * serviceRelationship + 0.20 * severity + 0.15 * signatureNovelty
 */
export function calculateCorrelationScore(input: ScoringInput): ScoreComponents {
  const eventTime = new Date(input.eventTimestamp).getTime();
  const incidentStartTime = new Date(input.incidentStartTimestamp).getTime();
  const deltaMinutes = (eventTime - incidentStartTime) / (1000 * 60);

  // 1. Time Proximity (weight: 0.40)
  // Events prior to incident start decay with standard scale 10.
  // Events occurring after start decay with steeper factor (scale 5).
  let timeProximity: number;
  if (deltaMinutes <= 0) {
    timeProximity = Math.exp(-Math.abs(deltaMinutes) / 10);
  } else {
    timeProximity = Math.exp(-Math.abs(deltaMinutes) / 5);
  }
  timeProximity = Math.max(0, Math.min(1, parseFloat(timeProximity.toFixed(4))));

  // 2. Service Relationship (weight: 0.25)
  // Same service = 1.0, direct dependency = 0.7, second-degree = 0.4, other = 0.0
  let serviceRelationship = 0.0;
  if (input.eventService.toLowerCase() === input.incidentService.toLowerCase()) {
    serviceRelationship = 1.0;
  } else if (input.serviceTopology?.directDependencies?.map((d) => d.toLowerCase()).includes(input.eventService.toLowerCase())) {
    serviceRelationship = 0.7;
  } else if (input.serviceTopology?.secondDegreeDependencies?.map((d) => d.toLowerCase()).includes(input.eventService.toLowerCase())) {
    serviceRelationship = 0.4;
  }

  // 3. Severity (weight: 0.20)
  // fatal/error = 1.0, warn/high = 0.5, info/low = 0.1
  let severityWeight = 0.1;
  const sev = input.severity.toLowerCase();
  if (sev === 'fatal' || sev === 'error' || sev === 'high') {
    severityWeight = 1.0;
  } else if (sev === 'warn' || sev === 'medium') {
    severityWeight = 0.5;
  } else {
    severityWeight = 0.1;
  }

  // 4. Signature Novelty (weight: 0.15)
  // 1.0 if signature absent in past 24h, else 0.3
  const signatureNovelty = input.isSignatureNovel !== false ? 1.0 : 0.3;

  // Composite Score
  const rawScore =
    0.4 * timeProximity +
    0.25 * serviceRelationship +
    0.2 * severityWeight +
    0.15 * signatureNovelty;

  const finalScore = parseFloat(Math.max(0, Math.min(1, rawScore)).toFixed(4));

  return {
    timeProximity,
    serviceRelationship,
    severity: severityWeight,
    signatureNovelty,
    finalScore,
  };
}

/**
 * Direct component-based scoring helper for testing and explainable breakdowns.
 */
export function calculateEvidenceScore(components: {
  timeProximity: number;
  serviceRelationship: number;
  severity: number;
  signatureNovelty: number;
}) {
  const rawScore =
    0.4 * components.timeProximity +
    0.25 * components.serviceRelationship +
    0.2 * components.severity +
    0.15 * components.signatureNovelty;

  const compositeScore = parseFloat(rawScore.toFixed(4));

  return {
    compositeScore,
    components,
    explanation: `Calculated explainable composite score: ${compositeScore} (timeProximity: ${components.timeProximity} * 0.40, serviceRelationship: ${components.serviceRelationship} * 0.25, severity: ${components.severity} * 0.20, signatureNovelty: ${components.signatureNovelty} * 0.15)`,
  };
}

/**
 * Ranks evidence items descending by composite score and attaches correlation notices to deployments.
 */
export function correlateEvidenceItems<T extends { type?: string; source?: string; compositeScore?: number; scoreComponents?: any; correlationNotice?: string }>(
  items: T[]
): (T & { compositeScore: number; correlationNotice?: string })[] {
  return [...items]
    .map((item) => {
      let score = item.compositeScore;
      if (score === undefined && item.scoreComponents) {
        const computed = calculateEvidenceScore(item.scoreComponents);
        score = computed.compositeScore;
      }
      const isDeployment = item.type === 'deployment' || item.source === 'deployments';
      return {
        ...item,
        compositeScore: score ?? 0,
        ...(isDeployment ? { correlationNotice: DEPLOYMENT_PROXIMITY_CORRELATION_NOTICE } : {}),
      };
    })
    .sort((a, b) => b.compositeScore - a.compositeScore);
}
