import express from 'express'
import cors from 'cors'
import helmet from 'helmet'
import rateLimit from 'express-rate-limit'
import { getPrismaClient } from '@smartflexi/shared-database'
import { createRequestLogger } from '@smartflexi/shared-logger'
import type { Logger } from '@smartflexi/shared-logger'
import { MetricsRegistry, createHttpMetricsMiddleware, createMetricsHandler } from '@smartflexi/shared-observability'
import type { IEventPublisher } from '@smartflexi/shared-events'
import type Redis from 'ioredis'
import type { PublicApiConfig } from './config/index'

import { correlationMiddleware } from './middleware/correlation'
import { createPublicAuthMiddleware } from './middleware/auth'
import { createErrorHandler } from './middleware/errorHandler'
import { createHealthRouter } from './health'
import { createPublicApiRouter } from './routes'

export function createApp(
  config: PublicApiConfig,
  redis: Redis,
  eventPublisher: IEventPublisher,
  logger: Logger,
): express.Application {
  const db = getPrismaClient(config.DATABASE_URL)

  const registry = new MetricsRegistry()
  const app = reportAppMetrics(registry, express())
  app.disable('x-powered-by')
  app.set('trust proxy', 1)
  app.use(helmet())
  app.use(cors({
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization', 'X-Correlation-Id', 'X-User-Id', 'X-Organization-Id', 'X-User-Role', 'X-Service-Key', 'X-API-Key', 'X-Signature', 'X-Timestamp', 'X-API-Version'],
  }))
  app.use(express.json({ limit: '2mb' }))
  app.use(correlationMiddleware)
  app.use(createRequestLogger(logger))
  app.use(createHttpMetricsMiddleware(registry) as unknown as express.RequestHandler)
  app.get('/metrics', createMetricsHandler(registry) as express.RequestHandler)
  app.use(rateLimit({
    windowMs: config.RATE_LIMIT_WINDOW_MS,
    max: config.RATE_LIMIT_MAX_REQUESTS,
    standardHeaders: true,
    legacyHeaders: false,
    skip: (req) => req.path.startsWith('/health') || req.path === '/metrics',
  }))

  app.use((req, res, next) => {
    if (req.path.startsWith('/api/v1/')) return createPublicAuthMiddleware(redis)(req, res, next)
    return next()
  })

  app.use(createHealthRouter(db, redis))
  app.use('/api/v1/public', createPublicApiRouter(db, redis, eventPublisher, logger))

  app.use((_req, res) => {
    res.status(404).json({ success: false, error: { code: 'NOT_FOUND', message: 'Route not found', statusCode: 404 } })
  })
  app.use(createErrorHandler(logger))

  return app
}

function reportAppMetrics(registry: MetricsRegistry, app: express.Application): express.Application {
  try {
    registry.counter('public_api_requests_total', 'Total public API requests received')
  } catch {
    // Ignore duplicate registration error in dev
  }
  return app
}
