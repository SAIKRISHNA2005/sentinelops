/**
 * SentinelOps Telemetry Module
 * Authors: Sai Krishnaa (Backend & Platform Lead)
 */

import { TelemetryController } from './telemetry.controller.ts';
import { TelemetryService } from './telemetry.service.ts';

export class TelemetryModule {
  public static readonly controllers = [TelemetryController];
  public static readonly providers = [TelemetryService];
}

