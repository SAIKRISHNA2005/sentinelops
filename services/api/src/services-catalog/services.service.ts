/**
 * Monitored Services Catalog Service
 * Traceability: Spec §6, §8
 * Authors: Sai Krishnaa (Backend & Platform Lead)
 */

import type { ServiceSummary } from '../contracts.ts';
import { createNotFoundError } from '../common/filters/problem-details-exception.filter.ts';

export class ServicesCatalogService {
  private services: ServiceSummary[] = [
    {
      id: '1b9d6bcd-bbfd-4b2d-9b5d-ab8dfbbd4bed',
      name: 'checkout-service',
      tier: 'tier-1',
      repositoryUrl: 'https://github.com/sentinelops/checkout-service',
    },
    {
      id: '2c8e7acf-ccfe-4c3e-8c6e-bc9eccfe5cfe',
      name: 'inventory-service',
      tier: 'tier-1',
      repositoryUrl: 'https://github.com/sentinelops/inventory-service',
    },
    {
      id: '3d9f8bda-ddaf-4d4f-9d7f-cdafddef6dae',
      name: 'payment-gateway-adapter',
      tier: 'tier-2',
      repositoryUrl: 'https://github.com/sentinelops/payment-gateway-adapter',
    },
  ];

  public async getServices(): Promise<ServiceSummary[]> {
    return [...this.services];
  }

  public async getServiceById(id: string): Promise<ServiceSummary> {
    const service = this.services.find((s) => s.id === id);
    if (!service) {
      throw createNotFoundError('Service', id, `/api/v1/services/${id}`);
    }
    return service;
  }
}
