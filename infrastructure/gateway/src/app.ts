import express from 'express'
import Redis from 'ioredis'
import { createSecurityMiddleware } from './middleware/security'
import { createAuthMiddleware } from './middleware/auth'
import { tracingMiddleware } from './middleware/tracing'
import { createRateLimitMiddleware } from './middleware/rateLimit'
import { registerRoutes } from './router'
import { createHealthRouter } from './health'
import type { loadGatewayConfig } from './config'

type GatewayConfig = ReturnType<typeof loadGatewayConfig>

export function createGatewayApp(config: GatewayConfig, redis: Redis): express.Application {
  const app = express()

  app.disable('x-powered-by')
  app.use(express.json({ limit: '10mb' }))
  app.use(tracingMiddleware)
  app.use(...(createSecurityMiddleware(config.cors.origins) as [express.RequestHandler, ...express.RequestHandler[]]))

  // Health checks before auth and rate limiting
  app.use('/health', createHealthRouter(redis, new Date()))

  // Rate limiting on all /api routes
  app.use('/api', createRateLimitMiddleware(redis, config.rateLimit.windowMs, config.rateLimit.maxRequests))

  // JWT authentication on all /api routes
  app.use('/api', createAuthMiddleware(config.jwtSecret, config.serviceKey))

  // Proxy routes to upstream services
  registerRoutes(app, config.services)

  // 404 fallback
  app.use((_req, res) => {
    res.status(404).json({
      success: false,
      error: { code: 'NOT_FOUND', message: 'Route not found', statusCode: 404 },
    })
  })

  return app
}
