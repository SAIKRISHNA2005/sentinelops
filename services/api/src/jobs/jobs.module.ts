/**
 * Jobs Module Definition
 * Authors: Sai Krishnaa (Backend & Platform Lead)
 */

import { JobsController } from './jobs.controller.ts';
import { JobsService } from './jobs.service.ts';

export class JobsModule {
  public static readonly controllers = [JobsController];
  public static readonly providers = [JobsService];
}

