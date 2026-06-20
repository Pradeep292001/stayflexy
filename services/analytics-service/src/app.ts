import express from 'express'
import cors from 'cors'
import helmet from 'helmet'
import rateLimit from 'express-rate-limit'
import { getPrismaClient } from '@smartflexi/shared-database'
import { createRequestLogger } from '@smartflexi/shared-logger'
import type { Logger } from '@smartflexi/shared-logger'
import { MetricsRegistry, createHttpMetricsMiddleware, createMetricsHandler } from '@smartflexi/shared-observability'
import type Redis from 'ioredis'
import type { AnalyticsConfig } from './config/index'

import { correlationMiddleware } from './middleware/correlation'
import { authMiddleware } from './middleware/auth'
import { createErrorHandler } from './middleware/errorHandler'

// Infrastructure
import { PrismaRevenueMetricRepository } from './infrastructure/database/PrismaRevenueMetricRepository'
import { PrismaAnalyticsSnapshotRepository } from './infrastructure/database/PrismaAnalyticsSnapshotRepository'
import { PrismaAnalyticsReportRepository } from './infrastructure/database/PrismaAnalyticsReportRepository'
import { AnalyticsCache } from './infrastructure/cache/AnalyticsCache'

// Aggregators
import { KpiCalculator } from './aggregators/KpiCalculator'
import { ReportAggregator } from './aggregators/ReportAggregator'

// Use cases
import { GetRevenueAnalytics } from './application/use-cases/GetRevenueAnalytics'
import { GetOccupancyAnalytics } from './application/use-cases/GetOccupancyAnalytics'
import { GetBookingAnalytics } from './application/use-cases/GetBookingAnalytics'
import { GetOperationsAnalytics } from './application/use-cases/GetOperationsAnalytics'
import { GetForecast } from './application/use-cases/GetForecast'
import { GetFinancialReport } from './application/use-cases/GetFinancialReport'
import { GetOccupancyReport } from './application/use-cases/GetOccupancyReport'
import { GetOtaReport } from './application/use-cases/GetOtaReport'
import { GetDashboard } from './application/use-cases/GetDashboard'
import { GenerateReport } from './application/use-cases/GenerateReport'
import { GetReport } from './application/use-cases/GetReport'

// Exports
import { ExportGenerator } from './exports/ExportGenerator'

// Interfaces
import { AnalyticsController } from './interfaces/http/AnalyticsController'
import { createAnalyticsApiRouter } from './interfaces/http/routes'
import { createHealthRouter } from './health'

export function createApp(config: AnalyticsConfig, redis: Redis, logger: Logger): express.Application {
  const db = getPrismaClient(config.DATABASE_URL)
  const cache = new AnalyticsCache(redis)
  const revenueMetricRepo = new PrismaRevenueMetricRepository(db)
  const snapshotRepo = new PrismaAnalyticsSnapshotRepository(db)
  const reportRepo = new PrismaAnalyticsReportRepository(db)
  const kpiCalculator = new KpiCalculator(db, logger)
  const reportAggregator = new ReportAggregator(db, revenueMetricRepo, snapshotRepo, kpiCalculator, logger)
  const exportGenerator = new ExportGenerator(reportAggregator, cache, logger)

  const getRevenueAnalytics = new GetRevenueAnalytics(revenueMetricRepo, kpiCalculator, cache, logger)
  const getOccupancyAnalytics = new GetOccupancyAnalytics(kpiCalculator, cache, logger)
  const getBookingAnalytics = new GetBookingAnalytics(db, cache, logger)
  const getOperationsAnalytics = new GetOperationsAnalytics(db, logger)
  const getForecast = new GetForecast(db, cache, logger)
  const getFinancialReport = new GetFinancialReport(reportAggregator, cache, logger)
  const getOccupancyReport = new GetOccupancyReport(reportAggregator, logger)
  const getOtaReport = new GetOtaReport(reportAggregator, logger)
  const getDashboard = new GetDashboard(db, kpiCalculator, cache, logger)
  const generateReport = new GenerateReport(reportRepo, reportAggregator, exportGenerator, logger)
  const getReport = new GetReport(reportRepo, logger)

  const controller = new AnalyticsController(
    getRevenueAnalytics, getOccupancyAnalytics, getBookingAnalytics, getOperationsAnalytics,
    getForecast, getFinancialReport, getOccupancyReport, getOtaReport, exportGenerator,
    getDashboard, generateReport, getReport,
  )

  const registry = new MetricsRegistry()

  const app = express()
  app.disable('x-powered-by')
  app.set('trust proxy', 1)
  app.use(helmet())
  app.use(cors({
    credentials: true,
    methods: ['GET', 'POST', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization', 'X-Correlation-Id', 'X-User-Id', 'X-Organization-Id', 'X-User-Role', 'X-Service-Key'],
  }))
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

  // Auth middleware on all /api/v1/* routes
  app.use((req, res, next) => {
    if (req.path.startsWith('/api/v1/')) return authMiddleware(req, res, next)
    return next()
  })

  app.use(createHealthRouter(redis))
  app.use(createAnalyticsApiRouter(controller))
  app.use((_req, res) => { res.status(404).json({ success: false, error: { code: 'NOT_FOUND', message: 'Route not found', statusCode: 404 } }) })
  app.use(createErrorHandler(logger))
  return app
}
