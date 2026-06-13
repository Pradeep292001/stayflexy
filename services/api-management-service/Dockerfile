FROM node:20-alpine AS deps
WORKDIR /workspace/services/api-management-service
COPY services/api-management-service/package*.json ./
RUN npm ci --only=production

FROM node:20-alpine AS build
WORKDIR /workspace
COPY packages ./packages
WORKDIR /workspace/services/api-management-service
COPY services/api-management-service/package*.json ./
RUN npm ci
COPY services/api-management-service/tsconfig.json ./
COPY services/api-management-service/src ./src
RUN npm run build

FROM node:20-alpine AS runner
WORKDIR /app
ENV NODE_ENV=production
RUN addgroup -S appuser && adduser -S -u 1001 -G appuser appuser
USER appuser
COPY --from=deps /workspace/services/api-management-service/node_modules ./node_modules
COPY --from=build /workspace/services/api-management-service/dist ./dist
EXPOSE 3018
HEALTHCHECK --interval=30s --timeout=10s --start-period=30s --retries=3 \
  CMD wget -qO- http://localhost:3018/health/live || exit 1
CMD ["node", "dist/main.js"]
