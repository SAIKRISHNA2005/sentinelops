/**
 * Incidents Module Definition
 * Authors: Sai Krishnaa (Backend & Platform Lead)
 */

import { IncidentsController } from './incidents.controller.ts';
import { IncidentsService } from './incidents.service.ts';
import { IncidentsRepository } from './incidents.repository.ts';

export class IncidentsModule {
  public static readonly controllers = [IncidentsController];
  public static readonly providers = [IncidentsService, IncidentsRepository];
}

