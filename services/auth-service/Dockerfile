# Build from monorepo root: docker build -f services/auth-service/Dockerfile .

# â”€â”€â”€ Stage 1: Production dependencies â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
FROM node:20-alpine AS deps
WORKDIR /workspace/services/auth-service
COPY services/auth-service/package*.json ./
RUN npm ci --only=production

# â”€â”€â”€ Stage 2: TypeScript build â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
FROM node:20-alpine AS build
WORKDIR /workspace
# Shared packages must be accessible at ../../packages/ relative to service dir
COPY packages ./packages
WORKDIR /workspace/services/auth-service
COPY services/auth-service/package*.json ./
RUN npm ci
COPY services/auth-service/tsconfig.json ./
COPY services/auth-service/src ./src
# tsc compiles, tsc-alias rewrites path aliases to relative paths in dist/
RUN npm run build

# â”€â”€â”€ Stage 3: Runtime â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
FROM node:20-alpine AS runner
WORKDIR /app
ENV NODE_ENV=production
RUN addgroup -S appuser && adduser -S -u 1001 -G appuser appuser
USER appuser
COPY --from=deps /workspace/services/auth-service/node_modules ./node_modules
COPY --from=build /workspace/services/auth-service/dist ./dist
COPY services/auth-service/package.json ./
EXPOSE 3001
HEALTHCHECK --interval=30s --timeout=10s --start-period=30s --retries=3 \
  CMD wget -qO- http://localhost:3001/health/live || exit 1
CMD ["node", "dist/main.js"]
