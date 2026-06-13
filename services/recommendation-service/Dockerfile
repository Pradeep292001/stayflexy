FROM node:20-alpine AS deps
WORKDIR /workspace/services/recommendation-service
COPY services/recommendation-service/package*.json ./
RUN npm ci --only=production

FROM node:20-alpine AS build
WORKDIR /workspace
COPY packages ./packages
WORKDIR /workspace/services/recommendation-service
COPY services/recommendation-service/package*.json ./
RUN npm ci
COPY services/recommendation-service/tsconfig.json ./
COPY services/recommendation-service/src ./src
RUN npm run build

FROM node:20-alpine AS runner
WORKDIR /app
ENV NODE_ENV=production
RUN addgroup -S appuser && adduser -S -u 1001 -G appuser appuser
USER appuser
COPY --from=deps /workspace/services/recommendation-service/node_modules ./node_modules
COPY --from=build /workspace/services/recommendation-service/dist ./dist
EXPOSE 3014
HEALTHCHECK --interval=30s --timeout=10s --start-period=30s --retries=3 \
  CMD wget -qO- http://localhost:3014/health/live || exit 1
CMD ["node", "dist/main.js"]
