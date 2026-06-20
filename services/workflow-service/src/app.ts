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
import type { WorkflowConfig } from './config/index'

import { correlationMiddleware } from './middleware/correlation'
import { authMiddleware } from './middleware/auth'
import { createErrorHandler } from './middleware/errorHandler'

import { PrismaWorkflowExecutionRepository } from './infrastructure/database/PrismaWorkflowExecutionRepository'
import { PrismaAutomationRuleRepository } from './infrastructure/database/PrismaAutomationRuleRepository'
import { WorkflowCache } from './infrastructure/cache/WorkflowCache'

import { ConditionEvaluator } from './engines/ConditionEvaluator'
import { WorkflowStepExecutor } from './engines/WorkflowStepExecutor'
import { WorkflowEngine } from './engines/WorkflowEngine'

import { CreateWorkflow } from './application/use-cases/CreateWorkflow'
import { ExecuteWorkflow } from './application/use-cases/ExecuteWorkflow'
import { RetryWorkflow } from './application/use-cases/RetryWorkflow'
import { GetWorkflow } from './application/use-cases/GetWorkflow'
import { ListWorkflows } from './application/use-cases/ListWorkflows'

import { WorkflowController } from './interfaces/http/WorkflowController'
import { createWorkflowApiRouter } from './interfaces/http/routes'
import { createHealthRouter } from './health'

// Legacy routes (kept for backward compatibility)
import { createWorkflowRouter as createLegacyWorkflowRouter } from './routes/index'

export function createApp(
  config: WorkflowConfig,
  redis: Redis,
  eventPublisher: IEventPublisher,
  logger: Logger,
): express.Application {
  const db = getPrismaClient(config.DATABASE_URL)
  const cache = new WorkflowCache(redis)
  const executionRepo = new PrismaWorkflowExecutionRepository(db)
  const ruleRepo = new PrismaAutomationRuleRepository(db)
  const conditionEvaluator = new ConditionEvaluator()
  const stepExecutor = new WorkflowStepExecutor(logger)
  const engine = new WorkflowEngine(
    executionRepo,
    ruleRepo,
    cache,
    conditionEvaluator,
    stepExecutor,
    eventPublisher,
    logger,
  )

  const createWorkflow = new CreateWorkflow(engine, logger)
  const executeWorkflow = new ExecuteWorkflow(engine, logger)
  const retryWorkflow = new RetryWorkflow(executionRepo, engine, logger)
  const getWorkflow = new GetWorkflow(executionRepo, cache)
  const listWorkflows = new ListWorkflows(executionRepo)

  const controller = new WorkflowController(
    createWorkflow,
    executeWorkflow,
    retryWorkflow,
    getWorkflow,
    listWorkflows,
    ruleRepo,
  )

  const registry = new MetricsRegistry()

  const app = express()
  app.disable('x-powered-by')
  app.use(helmet())
  app.use(
    cors({
      credentials: true,
      methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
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

  app.use((req, res, next) => {
    if (req.path.startsWith('/api/v1/')) return authMiddleware(req, res, next)
    return next()
  })

  app.use(createHealthRouter(redis))

  // New DDD workflow API
  app.use(createWorkflowApiRouter(controller))

  // Legacy automation/security/compliance/DR routes
  app.use('/api', createLegacyWorkflowRouter())

  app.use((_req, res) => {
    res.status(404).json({
      success: false,
      error: { code: 'NOT_FOUND', message: 'Route not found', statusCode: 404 },
    })
  })

  app.use(createErrorHandler(logger))

  return app
}
