# ==============================================================================
# SentinelOps PostgreSQL Durable Queue Worker Dockerfile
# Multi-stage production container build with non-root security context
# Traceability: Spec §7, §28, ADR-002 (SKIP LOCKED), Profile L Architecture
# Authors: Sai Krishnaa (Backend & Platform Lead)
# ==============================================================================

# Stage 1: Dependencies & Source Assembly
FROM node:25-alpine AS builder

WORKDIR /app

# Install security updates
RUN apk update && apk upgrade && rm -rf /var/cache/apk/*

# Copy workspace dependencies
COPY packages/contracts/ ./packages/contracts/
COPY database/ ./database/
COPY services/worker/ ./services/worker/

# Stage 2: Production Runtime
FROM node:25-alpine AS runner

WORKDIR /app

# Set environment
ENV NODE_ENV=production
ENV WORKER_ENABLED=true

# Copy application artifacts from builder
COPY --from=builder --chown=node:node /app/packages /app/packages
COPY --from=builder --chown=node:node /app/database /app/database
COPY --from=builder --chown=node:node /app/services/worker /app/services/worker

# Enforce non-root execution
USER node

# Launch PostgreSQL durable worker process
CMD ["node", "--experimental-strip-types", "services/worker/src/main.ts"]

