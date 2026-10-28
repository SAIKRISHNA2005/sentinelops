# ==============================================================================
# SentinelOps Next.js 15 App Router Frontend Dockerfile
# Multi-stage production container build with non-root security context
# Traceability: Spec §8, §10, Profile L Architecture
# Authors: Shylesh Kumar (Frontend & Product Lead)
# ==============================================================================

# Stage 1: Build & Source Assembly
FROM node:24-alpine AS builder

WORKDIR /app

# Install security updates
RUN apk update && apk upgrade && rm -rf /var/cache/apk/*

# Build-time API configuration (injected at build time, non-secret)
ARG NEXT_PUBLIC_API_BASE_URL=http://localhost:3001/api/v1
ENV NEXT_PUBLIC_API_BASE_URL=${NEXT_PUBLIC_API_BASE_URL}

# Copy workspace dependencies
COPY packages/contracts/ ./packages/contracts/
COPY apps/web/ ./apps/web/

# Stage 2: Production Runtime
FROM node:24-alpine AS runner

WORKDIR /app

# Ensure wget is available for health checks
RUN apk add --no-cache wget

# Set environment
ENV NODE_ENV=production
ENV PORT=3000

# Copy application artifacts from builder
COPY --from=builder --chown=node:node /app/packages /app/packages
COPY --from=builder --chown=node:node /app/apps/web /app/apps/web

# Enforce non-root execution
USER node

# Expose web console port
EXPOSE 3000

# Container Healthcheck (Liveness Probe)
HEALTHCHECK --interval=15s --timeout=5s --start-period=10s --retries=3 \
  CMD wget --no-verbose --tries=1 --spider http://localhost:3000/ || exit 1

# Launch Next.js web application
CMD ["npm", "start", "--prefix", "apps/web"]

