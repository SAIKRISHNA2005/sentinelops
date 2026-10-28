/**
 * Synthetic Demo Scenario Contract
 * Traceability: Spec §6, §14, Appendix P.4
 */

import type { IncidentSeverity } from './incidents.ts';

export interface ScenarioDefinition {
  id: string; // e.g. 'bad-deployment', 'memory-leak'
  title: string;
  description: string;
  targetService: string;
  severity: IncidentSeverity;
  estimatedDurationSeconds: number;
  isSimulatedOnly: boolean;
  tags: string[];
}

export interface ScenarioExecutionResult {
  scenarioId: string;
  incidentId: string; // UUID v4
  incidentNumber: string; // INC-\d{4}
  status: 'started' | 'completed' | 'failed';
  executionProfile: 'hosted_fixture' | 'local_compose';
  message: string;
  triggeredAt: string; // ISO-8601 UTC
}

