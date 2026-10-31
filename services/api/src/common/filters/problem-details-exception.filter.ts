/**
 * RFC 7807 Problem Details Global Exception Filter
 * Traceability: Spec §8.4, §9, ADR-001
 * Authors: Sai Krishnaa (Backend & Platform Lead)
 */

import type { ApiErrorResponse } from '../../contracts.ts';

export class ProblemDetailsError extends Error {
  public readonly status: number;
  public readonly type: string;
  public readonly title: string;
  public readonly detail: string;
  public readonly instance?: string;
  public readonly invalidParams?: Array<{ name: string; reason: string }>;

  constructor(params: {
    status: number;
    type?: string;
    title: string;
    detail: string;
    instance?: string;
    invalidParams?: Array<{ name: string; reason: string }>;
  }) {
    super(params.detail);
    this.name = 'ProblemDetailsError';
    this.status = params.status;
    this.type = params.type || `https://sentinelops.dev/errors/${params.status}`;
    this.title = params.title;
    this.detail = params.detail;
    this.instance = params.instance;
    this.invalidParams = params.invalidParams;
  }

  public toResponse(): ApiErrorResponse {
    return {
      type: this.type,
      title: this.title,
      status: this.status,
      detail: this.detail,
      instance: this.instance,
      invalidParams: this.invalidParams,
    };
  }
}

export function createConflictError(detail: string, instance?: string): ProblemDetailsError {
  return new ProblemDetailsError({
    status: 409,
    type: 'https://sentinelops.dev/errors/conflict',
    title: 'Conflict',
    detail,
    instance,
  });
}

export function createNotFoundError(resource: string, id: string, instance?: string): ProblemDetailsError {
  return new ProblemDetailsError({
    status: 404,
    type: 'https://sentinelops.dev/errors/not-found',
    title: 'Resource Not Found',
    detail: `${resource} with id '${id}' was not found.`,
    instance,
  });
}

export function createForbiddenError(detail: string, instance?: string): ProblemDetailsError {
  return new ProblemDetailsError({
    status: 403,
    type: 'https://sentinelops.dev/errors/forbidden',
    title: 'Forbidden',
    detail,
    instance,
  });
}

export function createUnauthorizedError(detail: string = 'Authentication required', instance?: string): ProblemDetailsError {
  return new ProblemDetailsError({
    status: 401,
    type: 'https://sentinelops.dev/errors/unauthorized',
    title: 'Unauthorized',
    detail,
    instance,
  });
}

export function createBadRequestError(detail: string, instance?: string): ProblemDetailsError {
  return new ProblemDetailsError({
    status: 400,
    type: 'https://sentinelops.dev/errors/bad-request',
    title: 'Bad Request',
    detail,
    instance,
  });
}

export function createValidationError(invalidParams: Array<{ name: string; reason: string }>, instance?: string): ProblemDetailsError {
  return new ProblemDetailsError({
    status: 422,
    type: 'https://sentinelops.dev/errors/unprocessable-entity',
    title: 'Unprocessable Entity',
    detail: 'Request body failed invariant validation.',
    instance,
    invalidParams,
  });
}

export function createUnprocessableEntityError(detail: string, instance?: string): ProblemDetailsError {
  return new ProblemDetailsError({
    status: 422,
    type: "https://sentinelops.dev/errors/unprocessable-entity",
    title: "Unprocessable Entity",
    detail,
    instance,
  });
}
