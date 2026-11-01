# ==============================================================================
# SentinelOps NestJS API Dockerfile
# Multi-stage production container build with non-root security context
# Traceability: Spec §7, §8, §28, Profile L Architecture
# Authors: Sai Krishnaa (Backend & Platform Lead)
# ==============================================================================

# Stage 1: Dependencies & Source Assembly
FROM node:24-alpine AS builder

WORKDIR /app

# Install security updates
RUN apk update && apk upgrade && rm -rf /var/cache/apk/*

# Copy all workspace package dependencies required by the API
# Dependency chain: api -> agent-runtime -> contracts + core + telemetry
COPY packages/contracts/ ./packages/contracts/
COPY packages/core/ ./packages/core/
COPY packages/telemetry/ ./packages/telemetry/
COPY packages/agent-runtime/ ./packages/agent-runtime/
COPY database/ ./database/
COPY services/api/ ./services/api/

# Install runtime production dependencies (zod)
RUN npm install --omit=dev --no-package-lock zod@^4.6.7

# Stage 2: Production Runtime
FROM node:24-alpine AS runner

WORKDIR /app

# Ensure wget is available for health checks
RUN apk add --no-cache wget

# Set environment
ENV NODE_ENV=production
ENV PORT=3001

# Copy application artifacts from builder
COPY --from=builder --chown=node:node /app/node_modules /app/node_modules
COPY --from=builder --chown=node:node /app/packages /app/packages
COPY --from=builder --chown=node:node /app/database /app/database
COPY --from=builder --chown=node:node /app/services/api /app/services/api

# Enforce non-root execution
USER node

# Expose API port
EXPOSE 3001

# Container Healthcheck (Liveness Probe)
HEALTHCHECK --interval=15s --timeout=5s --start-period=10s --retries=3 \
  CMD wget --no-verbose --tries=1 --spider http://localhost:3001/health/liveness || exit 1

# Launch NestJS API server
CMD ["node", "--experimental-strip-types", "services/api/src/main.ts"]
