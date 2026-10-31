/**
 * Settings & Provider Configuration Controller
 * Traceability: Spec §11.1, Task 9
 * Authors: Sai Krishnaa (Backend & Platform Lead)
 */

import { SettingsService } from './settings.service.ts';
import { ProblemDetailsError } from '../common/filters/problem-details-exception.filter.ts';

export class SettingsController {
  private readonly settingsService: SettingsService;

  constructor(settingsService: SettingsService) {
    this.settingsService = settingsService;
  }

  public getProviderStatuses(userRole?: string) {
    if (userRole === 'viewer') {
      throw new ProblemDetailsError({
        status: 403,
        title: 'Forbidden',
        detail: 'Role "viewer" is restricted from accessing provider configuration settings.',
      });
    }

    return {
      providers: this.settingsService.getProviderStatuses(),
      timestamp: new Date().toISOString(),
    };
  }
}

