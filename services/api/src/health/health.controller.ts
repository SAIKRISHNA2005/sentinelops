/**
 * Health Check Controller
 * Traceability: Spec §4, §20
 * Authors: Sai Krishnaa (Backend & Platform Lead)
 */

import { HealthService } from './health.service.ts';

export class HealthController {
  private readonly healthService: HealthService;

  constructor(healthService: HealthService = new HealthService()) {
    this.healthService = healthService;
  }

  public getLiveness() {
    return this.healthService.getLiveness();
  }

  public getPing() {
    return this.healthService.getPing();
  }

  public async getReadiness() {
    return this.healthService.getReadiness();
  }
}
