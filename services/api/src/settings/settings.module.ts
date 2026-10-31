/**
 * Settings Domain Module
 * Authors: Sai Krishnaa (Backend & Platform Lead)
 */

import { SettingsService } from './settings.service.ts';
import { SettingsController } from './settings.controller.ts';

export class SettingsModule {
  public static createController(): SettingsController {
    const service = new SettingsService();
    return new SettingsController(service);
  }
}

