/**
 * Investigations Domain Module
 * Authors: Sai Krishnaa (Backend & Platform Lead)
 */

import { InvestigationsService } from './investigations.service.ts';
import { InvestigationsController } from './investigations.controller.ts';

export class InvestigationsModule {
  public static createController(): InvestigationsController {
    const service = new InvestigationsService();
    return new InvestigationsController(service);
  }
}

