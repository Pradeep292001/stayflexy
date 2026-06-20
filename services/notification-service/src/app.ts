import express from 'express'
import cors from 'cors'
import helmet from 'helmet'
import rateLimit from 'express-rate-limit'
import { getPrismaClient } from '@smartflexi/shared-database'
import { createRequestLogger } from '@smartflexi/shared-logger'
import type { Logger } from '@smartflexi/shared-logger'
import { MetricsRegistry, createHttpMetricsMiddleware, createMetricsHandler } from '@smartflexi/shared-observability'
import type Redis from 'ioredis'
import type { IEventPublisher } from '@smartflexi/shared-events'
import type { NotificationConfig } from './config/index'

import { correlationMiddleware } from './middleware/correlation'
import { authMiddleware } from './middleware/auth'
import { createErrorHandler } from './middleware/errorHandler'

import { PrismaNotificationRepository } from './infrastructure/database/PrismaNotificationRepository'
import { PrismaTemplateRepository } from './infrastructure/database/PrismaTemplateRepository'
import { NotificationCache } from './infrastructure/cache/NotificationCache'
import { ProviderFactory } from './providers/ProviderFactory'
import { TemplateRenderer } from './templates/TemplateRenderer'

import { SendNotification } from './application/use-cases/SendNotification'
import { RetryNotification } from './application/use-cases/RetryNotification'
import { GetNotification } from './application/use-cases/GetNotification'
import { ListNotifications } from './application/use-cases/ListNotifications'

import { NotificationController } from './interfaces/http/NotificationController'
import { createNotificationApiRouter } from './interfaces/http/routes'
import { createHealthRouter } from './health'

export function createApp(
  config: NotificationConfig,
  redis: Redis,
  eventPublisher: IEventPublisher,
  logger: Logger,
): express.Application {
  const db = getPrismaClient(config.DATABASE_URL)
  const cache = new NotificationCache(redis)
  const notificationRepo = new PrismaNotificationRepository(db)
  const templateRepo = new PrismaTemplateRepository(db)
  const providerFactory = new ProviderFactory(logger)
  const templateRenderer = new TemplateRenderer()

  const sendNotification = new SendNotification(
    notificationRepo,
    templateRepo,
    providerFactory,
    templateRenderer,
    cache,
    eventPublisher,
    logger,
  )
  const retryNotification = new RetryNotification(
    notificationRepo,
    providerFactory,
    eventPublisher,
    logger,
  )
  const getNotification = new GetNotification(notificationRepo)
  const listNotifications = new ListNotifications(notificationRepo)

  const controller = new NotificationController(
    sendNotification,
    retryNotification,
    getNotification,
    listNotifications,
    templateRepo,
  )

  const registry = new MetricsRegistry()

  const app = express()
  app.disable('x-powered-by')
  app.use(helmet())
  app.use(
    cors({
      credentials: true,
      methods: ['GET', 'POST', 'PATCH', 'OPTIONS'],
      allowedHeaders: [
        'Content-Type',
        'Authorization',
        'X-Correlation-Id',
        'X-User-Id',
        'X-Organization-Id',
        'X-User-Role',
      ],
    }),
  )
  app.use(express.json({ limit: '1mb' }))
  app.use(correlationMiddleware)
  app.use(createRequestLogger(logger))
  app.use(createHttpMetricsMiddleware(registry) as unknown as express.RequestHandler)
  app.get('/metrics', createMetricsHandler(registry) as unknown as express.RequestHandler)
  app.use(rateLimit({
    windowMs: config.RATE_LIMIT_WINDOW_MS,
    max: config.RATE_LIMIT_MAX_REQUESTS,
    standardHeaders: true,
    legacyHeaders: false,
    skip: (req) => req.path.startsWith('/health') || req.path === '/metrics',
  }))

  app.use((req, res, next) => {
    if (req.path.startsWith('/api/v1/')) return authMiddleware(req, res, next)
    return next()
  })

  app.use(createHealthRouter(redis))
  app.use(createNotificationApiRouter(controller))

  // 404 fallback
  app.use((_req, res) => {
    res.status(404).json({
      success: false,
      error: {
        code: 'NOT_FOUND',
        message: 'Route not found',
        statusCode: 404,
      },
    })
  })

  app.use(createErrorHandler(logger))

  return app
}
