/**
 * Health Module Definition
 * Authors: Sai Krishnaa (Backend & Platform Lead)
 */

import { HealthController } from './health.controller.ts';
import { HealthService } from './health.service.ts';

export class HealthModule {
  public static readonly controllers = [HealthController];
  public static readonly providers = [HealthService];
}

