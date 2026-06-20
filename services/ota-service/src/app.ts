import express, { type Request, type Response } from 'express'
import cors from 'cors'
import helmet from 'helmet'
import rateLimit from 'express-rate-limit'
import { getPrismaClient } from '@smartflexi/shared-database'
import { createRequestLogger } from '@smartflexi/shared-logger'
import type { Logger } from '@smartflexi/shared-logger'
import { MetricsRegistry, createHttpMetricsMiddleware, createMetricsHandler } from '@smartflexi/shared-observability'
import type { IEventPublisher } from '@smartflexi/shared-events'
import type Redis from 'ioredis'
import type { OtaConfig } from './config/index'

// Middleware
import { correlationMiddleware } from './middleware/correlation'
import { createErrorHandler } from './middleware/errorHandler'

// Infrastructure
import { PrismaOtaProviderRepository } from './infrastructure/database/PrismaOtaProviderRepository'
import { PrismaOtaMappingRepository } from './infrastructure/database/PrismaOtaMappingRepository'
import { PrismaSyncJobRepository } from './infrastructure/database/PrismaSyncJobRepository'
import { PrismaOtaReservationRepository } from './infrastructure/database/PrismaOtaReservationRepository'
import { OtaSyncCache } from './infrastructure/cache/OtaSyncCache'
import { OtaDistributedLock } from './infrastructure/locking/OtaDistributedLock'
import { OtaEventPublisher } from './infrastructure/events/OtaEventPublisher'

// Adapters
import { AdapterFactory } from './adapters/AdapterFactory'

// Use cases
import { ConnectOtaProvider } from './application/use-cases/ConnectOtaProvider'
import { SyncInventory } from './application/use-cases/SyncInventory'
import { SyncRates } from './application/use-cases/SyncRates'
import { SyncReservations } from './application/use-cases/SyncReservations'
import { ImportReservation } from './application/use-cases/ImportReservation'
import { GetSyncStatus } from './application/use-cases/GetSyncStatus'
import { GetReconciliation } from './application/use-cases/GetReconciliation'

// Reconciliation
import { ReconciliationEngine } from './reconciliation/ReconciliationEngine'

// Interfaces
import { OtaController } from './interfaces/http/OtaController'
import { createOtaApiRouter } from './interfaces/http/routes'
import { createHealthRouter } from './health'

export function createApp(
  config: OtaConfig,
  redis: Redis,
  eventPublisher: IEventPublisher,
  logger: Logger,
): express.Application {
  const db = getPrismaClient(config.DATABASE_URL)

  // ── Infrastructure ────────────────────────────────────────────────────────
  const providerRepo = new PrismaOtaProviderRepository(db)
  const mappingRepo = new PrismaOtaMappingRepository(db)
  const syncJobRepo = new PrismaSyncJobRepository(db)
  const reservationRepo = new PrismaOtaReservationRepository(db)
  const cache = new OtaSyncCache(redis)
  const lock = new OtaDistributedLock(redis, logger)
  const otaEventPublisher = new OtaEventPublisher(eventPublisher, logger)
  const adapterFactory = new AdapterFactory(logger)

  // ── Reconciliation ─────────────────────────────────────────────────────────
  const reconciliationEngine = new ReconciliationEngine(
    syncJobRepo,
    reservationRepo,
    mappingRepo,
    cache,
    logger,
  )

  // ── Use Cases ──────────────────────────────────────────────────────────────
  const connectOtaProvider = new ConnectOtaProvider(providerRepo, mappingRepo, otaEventPublisher, logger)
  const syncInventory = new SyncInventory(
    providerRepo, mappingRepo, syncJobRepo, cache, lock, otaEventPublisher, adapterFactory, logger,
  )
  const syncRates = new SyncRates(
    providerRepo, mappingRepo, syncJobRepo, cache, lock, otaEventPublisher, adapterFactory, logger,
  )
  const syncReservations = new SyncReservations(
    providerRepo, mappingRepo, syncJobRepo, reservationRepo, cache, lock, otaEventPublisher, adapterFactory, logger,
  )
  const importReservation = new ImportReservation(reservationRepo, otaEventPublisher, logger)
  const getSyncStatus = new GetSyncStatus(syncJobRepo, cache, logger)
  const getReconciliation = new GetReconciliation(reconciliationEngine, logger)

  // ── Controller ─────────────────────────────────────────────────────────────
  const controller = new OtaController(
    connectOtaProvider,
    syncInventory,
    syncRates,
    syncReservations,
    importReservation,
    getSyncStatus,
    getReconciliation,
    providerRepo,
    mappingRepo,
    reservationRepo,
  )

  // ── Express App ────────────────────────────────────────────────────────────
  const registry = new MetricsRegistry()
  const app = express()
  app.disable('x-powered-by')
  app.set('trust proxy', 1)

  app.use(helmet())
  app.use(cors({
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization', 'X-Correlation-Id', 'X-User-Id', 'X-Organization-Id', 'X-User-Role'],
  }))
  app.use(express.json({ limit: '2mb' }))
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

  // Health routes (no auth required)
  app.use(createHealthRouter(redis))

  // OTA API routes
  app.use(createOtaApiRouter(controller))

  // 404 handler
  app.use((_req: Request, res: Response) => {
    res.status(404).json({
      success: false,
      error: { code: 'NOT_FOUND', message: 'Route not found', statusCode: 404 },
    })
  })

  // Error handler (must be last)
  app.use(createErrorHandler(logger))

  return app
}
