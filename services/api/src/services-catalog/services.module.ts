/**
 * Services Catalog Module Definition
 * Authors: Sai Krishnaa (Backend & Platform Lead)
 */

import { ServicesCatalogController } from './services.controller.ts';
import { ServicesCatalogService } from './services.service.ts';

export class ServicesCatalogModule {
  public static readonly controllers = [ServicesCatalogController];
  public static readonly providers = [ServicesCatalogService];
}

