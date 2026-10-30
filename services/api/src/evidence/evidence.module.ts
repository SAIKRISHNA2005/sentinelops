/**
 * SentinelOps Evidence Module
 * Authors: Sai Krishnaa (Backend & Infrastructure Lead)
 * Traceability: Spec §6 Feature 5, §14, §15, Appendix N.1
 */

import { EvidenceController } from './evidence.controller.ts';
import { EvidenceCorrelationService } from './evidence-correlation.service.ts';
import { GitHubSourceLookupService } from './github-source-lookup.service.ts';
import { FixtureEvidenceSource } from './fixture-evidence-source.service.ts';
import { LiveEvidenceSource } from './live-evidence-source.service.ts';

export class EvidenceModule {
  public static createController() {
    const sourceLookup = new GitHubSourceLookupService();
    const mode = (process.env.EVIDENCE_SOURCE_MODE || 'fixture').toLowerCase();
    const evidenceSource = mode === 'live' ? new LiveEvidenceSource(undefined, undefined, sourceLookup) : new FixtureEvidenceSource(sourceLookup);
    const correlationService = new EvidenceCorrelationService(evidenceSource, sourceLookup);

    return new EvidenceController(correlationService, sourceLookup, evidenceSource);
  }
}

