# ==============================================================================
# SentinelOps Notifications Demo Service Dockerfile
# Multi-stage production container build with non-root security context
# Authors: Shylesh Kumar (Frontend & Product Lead)
# ==============================================================================

FROM node:24-alpine AS builder
WORKDIR /app
RUN apk update && apk upgrade && rm -rf /var/cache/apk/*
COPY services/demo/notifications/ ./services/demo/notifications/

FROM node:24-alpine AS runner
WORKDIR /app
RUN apk add --no-cache wget
ENV NODE_ENV=production
ENV PORT=4003

COPY --from=builder --chown=node:node /app/services/demo/notifications /app/services/demo/notifications
USER node
EXPOSE 4003

HEALTHCHECK --interval=10s --timeout=3s --retries=3 \
  CMD wget --no-verbose --tries=1 --spider http://localhost:4003/health || exit 1

CMD ["node", "--experimental-strip-types", "services/demo/notifications/src/main.ts"]

