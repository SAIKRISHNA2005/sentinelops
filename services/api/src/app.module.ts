/**
 * Root Application Module
 * Traceability: Spec §6, §7, §8, §10, §11, §14, §15, docs/architecture/backend-architecture.md
 * Authors: Sai Krishnaa (Backend & Platform Lead)
 */

import { HealthModule } from './health/health.module.ts';
import { IncidentsModule } from './incidents/incidents.module.ts';
import { JobsModule } from './jobs/jobs.module.ts';
import { ServicesCatalogModule } from './services-catalog/services.module.ts';
import { AuditModule } from './audit/audit.module.ts';
import { AuthModule } from './auth/auth.module.ts';
import { TelemetryModule } from './telemetry/telemetry.module.ts';
import { WebhooksModule } from './webhooks/webhooks.module.ts';
import { EvidenceModule } from './evidence/evidence.module.ts';
import { InvestigationsModule } from './investigations/investigations.module.ts';
import { SettingsModule } from './settings/settings.module.ts';
import { RemediationModule } from './remediation/remediation.module.ts';
import { RunbooksModule } from './runbooks/runbooks.module.ts';
import { ReportsModule } from './reports/reports.module.ts';
import { CacheModule } from './cache/cache.module.ts';

export class AppModule {
  public static readonly modules = [
    HealthModule,
    IncidentsModule,
    JobsModule,
    ServicesCatalogModule,
    AuditModule,
    AuthModule,
    TelemetryModule,
    WebhooksModule,
    EvidenceModule,
    InvestigationsModule,
    SettingsModule,
    RemediationModule,
    RunbooksModule,
    ReportsModule,
    CacheModule,
  ];
}
