/**
 * Monitored Services Controller
 * Traceability: Spec §6, §8
 * Authors: Sai Krishnaa (Backend & Platform Lead)
 */

import { ServicesCatalogService } from './services.service.ts';

export class ServicesCatalogController {
  private readonly service: ServicesCatalogService;

  constructor(service: ServicesCatalogService = new ServicesCatalogService()) {
    this.service = service;
  }

  public async getAll() {
    return this.service.getServices();
  }

  public async getOne(id: string) {
    return this.service.getServiceById(id);
  }
}
