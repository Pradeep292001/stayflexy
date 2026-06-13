FROM node:20-alpine AS deps
WORKDIR /workspace/services/inventory-service
COPY services/inventory-service/package*.json ./
RUN npm ci --only=production

FROM node:20-alpine AS build
WORKDIR /workspace
COPY packages ./packages
WORKDIR /workspace/services/inventory-service
COPY services/inventory-service/package*.json ./
RUN npm ci
COPY services/inventory-service/tsconfig.json ./
COPY services/inventory-service/src ./src
RUN npm run build

# Build from monorepo root: docker build -f services/inventory-service/Dockerfile .

FROM node:20-alpine AS runner
WORKDIR /app
ENV NODE_ENV=production
RUN addgroup -S appuser && adduser -S -u 1001 -G appuser appuser
USER appuser
COPY --from=deps /workspace/services/inventory-service/node_modules ./node_modules
COPY --from=build /workspace/services/inventory-service/dist ./dist
COPY services/inventory-service/package.json ./
EXPOSE 3004
HEALTHCHECK --interval=30s --timeout=10s --start-period=30s --retries=3 \
  CMD wget -qO- http://localhost:3004/health/live || exit 1
CMD ["node", "dist/main.js"]
