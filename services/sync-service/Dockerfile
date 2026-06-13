FROM node:20-alpine AS deps
WORKDIR /workspace/services/sync-service
COPY services/sync-service/package*.json ./
RUN npm ci --only=production

FROM node:20-alpine AS build
WORKDIR /workspace
COPY packages ./packages
WORKDIR /workspace/services/sync-service
COPY services/sync-service/package*.json ./
RUN npm ci
COPY services/sync-service/tsconfig.json ./
COPY services/sync-service/src ./src
RUN npm run build

FROM node:20-alpine AS runner
WORKDIR /app
ENV NODE_ENV=production
RUN addgroup -S appuser && adduser -S -u 1001 -G appuser appuser
USER appuser
COPY --from=deps /workspace/services/sync-service/node_modules ./node_modules
COPY --from=build /workspace/services/sync-service/dist ./dist
COPY services/sync-service/package.json ./
EXPOSE 3023
HEALTHCHECK --interval=30s --timeout=10s --start-period=30s --retries=3 \
  CMD wget -qO- http://localhost:3023/health/live || exit 1
CMD ["node", "dist/main.js"]
