/**
 * Monitored Services Catalog Controller
 * Traceability: Spec §6, §8, Appendix A (RBAC)
 * Authors: Sai Krishnaa (Backend & Platform Lead)
 */

import { ServicesCatalogService } from './services.service.ts';
import { RolesGuard } from '../common/guards/roles.guard.ts';
import type {
  CreateServiceDto,
  UpdateServiceDto,
  ServiceTier,
  UserRole,
} from '../contracts.ts';

export class ServicesCatalogController {
  private readonly service: ServicesCatalogService;
  private readonly operatorGuard = new RolesGuard(['admin', 'responder', 'operator']);
  private readonly adminGuard = new RolesGuard(['admin']);

  constructor(service: ServicesCatalogService = new ServicesCatalogService()) {
    this.service = service;
  }

  public async getAll(includeArchived = false, tier?: ServiceTier) {
    return this.service.getServices(includeArchived, tier);
  }

  public async getOne(id: string) {
    return this.service.getServiceById(id);
  }

  public async create(dto: CreateServiceDto, user?: { id?: string; name?: string; role?: UserRole }) {
    this.operatorGuard.canActivate(user?.role);
    return this.service.createService(dto, user);
  }

  public async update(id: string, dto: UpdateServiceDto, user?: { id?: string; name?: string; role?: UserRole }) {
    this.operatorGuard.canActivate(user?.role);
    return this.service.updateService(id, dto, user);
  }

  public async delete(id: string, user?: { id?: string; name?: string; role?: UserRole }) {
    this.operatorGuard.canActivate(user?.role);
    return this.service.archiveService(id, user);
  }
}
