/**
 * Root Application Module
 * Traceability: Spec §7, §8, §14, §15, docs/architecture/backend-architecture.md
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
  ];
}
