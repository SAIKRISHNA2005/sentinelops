/**
 * Monitored Services Catalog Domain Service
 * Traceability: Spec §6, §8, Appendix Q.3 Invariants
 * Authors: Sai Krishnaa (Backend & Platform Lead)
 */

import {
  type ServiceSummary,
  type ServiceDetail,
  type CreateServiceDto,
  type UpdateServiceDto,
  type ServiceTier,
  type EnvironmentName,
  UUID_V4_REGEX,
} from '../contracts.ts';
import {
  createConflictError,
  createNotFoundError,
  createValidationError,
  createBadRequestError,
} from '../common/filters/problem-details-exception.filter.ts';
import { AuditService } from '../audit/audit.service.ts';
import { CacheService } from '../cache/cache.service.ts';

export class ServicesCatalogService {
  private services: Map<string, ServiceDetail> = new Map();
  private readonly auditService: AuditService;
  private readonly cacheService?: CacheService;

  constructor(auditService: AuditService = new AuditService(), cacheService?: CacheService) {
    this.auditService = auditService;
    this.cacheService = cacheService;
    this.seedDefaultServices();
  }

  public getCacheService(): CacheService | undefined {
    return this.cacheService;
  }

  private seedDefaultServices(): void {
    const defaultServices: ServiceDetail[] = [
      {
        id: '1b9d6bcd-bbfd-4b2d-9b5d-ab8dfbbd4bed',
        name: 'checkout-service',
        tier: 'tier-1',
        environment: 'production',
        repositoryUrl: 'https://github.com/sentinelops/checkout-service',
        repositoryName: 'checkout-service',
        description: 'Core e-commerce checkout and order placement pipeline',
        dependencies: ['inventory-service', 'payment-gateway-adapter'],
        activeIncidentCount: 1,
        version: 1,
        createdAt: '2026-10-25T00:00:00.000Z',
        updatedAt: '2026-10-25T00:00:00.000Z',
      },
      {
        id: '2c8e7acf-ccfe-4c3e-8c6e-bc9eccfe5cfe',
        name: 'inventory-service',
        tier: 'tier-1',
        environment: 'production',
        repositoryUrl: 'https://github.com/sentinelops/inventory-service',
        repositoryName: 'inventory-service',
        description: 'Real-time stock reservation and warehouse inventory catalog',
        dependencies: ['postgres-cluster'],
        activeIncidentCount: 0,
        version: 1,
        createdAt: '2026-10-25T00:00:00.000Z',
        updatedAt: '2026-10-25T00:00:00.000Z',
      },
      {
        id: '3d9f8bda-ddaf-4d4f-9d7f-cdafddef6dae',
        name: 'payment-gateway-adapter',
        tier: 'tier-2',
        environment: 'production',
        repositoryUrl: 'https://github.com/sentinelops/payment-gateway-adapter',
        repositoryName: 'payment-gateway-adapter',
        description: 'Third-party PSP circuit breaker and transaction settlement bridge',
        dependencies: [],
        activeIncidentCount: 0,
        version: 1,
        createdAt: '2026-10-25T00:00:00.000Z',
        updatedAt: '2026-10-25T00:00:00.000Z',
      },
    ];

    for (const svc of defaultServices) {
      this.services.set(svc.id, svc);
    }
  }

  public async getServices(includeArchived = false, tierFilter?: ServiceTier): Promise<ServiceSummary[]> {
    if (this.cacheService) {
      const cacheKey = this.cacheService.buildKey('services', 'catalog', 'production', {
        includeArchived,
        tierFilter,
      });
      return this.cacheService.wrap(cacheKey, 60, async () => this.fetchServicesInternal(includeArchived, tierFilter));
    }
    return this.fetchServicesInternal(includeArchived, tierFilter);
  }

  private fetchServicesInternal(includeArchived = false, tierFilter?: ServiceTier): ServiceSummary[] {
    const result: ServiceSummary[] = [];

    for (const service of this.services.values()) {
      if (!includeArchived && service.archivedAt) {
        continue;
      }
      if (tierFilter && service.tier !== tierFilter) {
        continue;
      }

      result.push({
        id: service.id,
        name: service.name,
        tier: service.tier,
        environment: service.environment,
        repositoryUrl: service.repositoryUrl,
        repositoryName: service.repositoryName,
        description: service.description,
        dependencies: service.dependencies,
        version: service.version,
        createdAt: service.createdAt,
        updatedAt: service.updatedAt,
        archivedAt: service.archivedAt,
      });
    }

    return result;
  }

  public async getServiceById(id: string): Promise<ServiceDetail> {
    if (!UUID_V4_REGEX.test(id)) {
      throw createValidationError(
        [{ name: 'id', reason: 'Must be a valid UUID v4' }],
        `/api/v1/services/${id}`
      );
    }

    const service = this.services.get(id);
    if (!service) {
      throw createNotFoundError('Service', id, `/api/v1/services/${id}`);
    }

    return { ...service };
  }

  public async createService(
    dto: CreateServiceDto,
    actor: { id?: string; name?: string } = { name: 'system' }
  ): Promise<ServiceDetail> {
    const invalidParams: Array<{ name: string; reason: string }> = [];

    if (!dto.name || dto.name.trim().length === 0) {
      invalidParams.push({ name: 'name', reason: 'Service name cannot be empty' });
    } else if (!/^[a-z0-9-]+$/.test(dto.name)) {
      invalidParams.push({
        name: 'name',
        reason: 'Service name must be a lowercase slug containing only letters, numbers, and hyphens',
      });
    }

    if (!['tier-1', 'tier-2', 'tier-3'].includes(dto.tier)) {
      invalidParams.push({ name: 'tier', reason: 'Tier must be one of: tier-1, tier-2, tier-3' });
    }

    const environment: EnvironmentName = dto.environment || 'production';
    if (!['production', 'staging', 'development'].includes(environment)) {
      invalidParams.push({
        name: 'environment',
        reason: 'Environment must be one of: production, staging, development',
      });
    }

    // Check duplicate name among active services
    for (const svc of this.services.values()) {
      if (!svc.archivedAt && svc.name === dto.name) {
        invalidParams.push({ name: 'name', reason: `Service with name '${dto.name}' already exists` });
        break;
      }
    }

    if (invalidParams.length > 0) {
      throw createBadRequestError(
        invalidParams.map((p) => `${p.name}: ${p.reason}`).join('; '),
        '/api/v1/services'
      );
    }

    const crypto = await import('node:crypto');
    const now = new Date().toISOString();
    const newId = crypto.randomUUID();

    const newService: ServiceDetail = {
      id: newId,
      name: dto.name,
      tier: dto.tier,
      environment,
      repositoryUrl: dto.repositoryUrl,
      repositoryName: dto.repositoryName || dto.name,
      description: dto.description || '',
      dependencies: dto.dependencies || [],
      activeIncidentCount: 0,
      version: 1,
      createdAt: now,
      updatedAt: now,
    };

    this.services.set(newId, newService);

    // Record immutable audit event
    await this.auditService.recordAuditEvent({
      eventType: 'service.registered',
      actorId: actor.id || 'system',
      actorRole: 'admin',
      targetEntity: 'service',
      targetId: newId,
      action: 'register',
      outcome: 'success',
      metadata: {
        name: newService.name,
        tier: newService.tier,
        environment: newService.environment,
      },
    });

    if (this.cacheService) { await this.cacheService.invalidateDomain('services'); }
    return { ...newService };
  }

  public async updateService(
    id: string,
    dto: UpdateServiceDto,
    actor: { id?: string; name?: string } = { name: 'system' }
  ): Promise<ServiceDetail> {
    const existing = await this.getServiceById(id);

    // Optimistic Concurrency Control
    if (dto.version !== existing.version) {
      throw createConflictError(
        `Optimistic concurrency violation: client provided version ${dto.version}, but current database version is ${existing.version}.`,
        `/api/v1/services/${id}`
      );
    }

    const now = new Date().toISOString();
    const updated: ServiceDetail = {
      ...existing,
      tier: dto.tier || existing.tier,
      environment: dto.environment || existing.environment,
      repositoryUrl: dto.repositoryUrl ?? existing.repositoryUrl,
      repositoryName: dto.repositoryName ?? existing.repositoryName,
      description: dto.description ?? existing.description,
      dependencies: dto.dependencies ?? existing.dependencies,
      version: existing.version + 1,
      updatedAt: now,
    };

    this.services.set(id, updated);

    await this.auditService.recordAuditEvent({
      eventType: 'service.updated',
      actorId: actor.id || 'system',
      actorRole: 'admin',
      targetEntity: 'service',
      targetId: id,
      action: 'update',
      outcome: 'success',
      metadata: {
        version: updated.version,
        tier: updated.tier,
      },
    });

    if (this.cacheService) { await this.cacheService.invalidateDomain('services'); }
    return { ...updated };
  }

  public async archiveService(
    id: string,
    actor: { id?: string; name?: string } = { name: 'system' }
  ): Promise<ServiceDetail> {
    const existing = await this.getServiceById(id);

    if (existing.archivedAt) {
      return existing; // already soft-deleted
    }

    const now = new Date().toISOString();
    const archived: ServiceDetail = {
      ...existing,
      archivedAt: now,
      version: existing.version + 1,
      updatedAt: now,
    };

    this.services.set(id, archived);

    await this.auditService.recordAuditEvent({
      eventType: 'service.archived',
      actorId: actor.id || 'system',
      actorRole: 'admin',
      targetEntity: 'service',
      targetId: id,
      action: 'archive',
      outcome: 'success',
      metadata: {
        archivedAt: now,
      },
    });

    if (this.cacheService) { await this.cacheService.invalidateDomain('services'); }
    return { ...archived };
  }
}
