import { Router, Request, Response, NextFunction } from 'express'
import type { PrismaClient } from '@smartflexi/shared-database'
import type Redis from 'ioredis'
import type { IEventPublisher } from '@smartflexi/shared-events'
import type { Logger } from '@smartflexi/shared-logger'
import { ForbiddenError, BadRequestError, NotFoundError } from '@smartflexi/shared-errors'

export function createPublicApiRouter(
  db: PrismaClient,
  redis: Redis,
  eventPublisher: IEventPublisher,
  logger: Logger
): Router {
  const router = Router()

  // Middleware: Rate Limiting & Throttling
  const rateLimitAndMeteringMiddleware = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      if (req.user?.isServiceCall) {
        next()
        return
      }

      const apiKeyId = req.apiKeyId
      const orgId = req.user?.organizationId

      if (!apiKeyId || !orgId) {
        throw new BadRequestError('API key validation context missing')
      }

      // Fetch key metadata from Redis cache
      const cacheKey = `api-key:cache:${req.headers['x-api-key']}`
      const keyDataStr = await redis.get(cacheKey)
      if (!keyDataStr) {
        throw new BadRequestError('API key session invalid')
      }
      const keyData = JSON.parse(keyDataStr)

      const windowMs = keyData.rateLimitWindowMs || 60000
      const maxRequests = keyData.rateLimitMaxRequests || 100

      // Rate limit check in Redis
      const limitKey = `rate-limit:${apiKeyId}:${Math.floor(Date.now() / windowMs)}`
      const requestCount = await redis.incr(limitKey)
      if (requestCount === 1) {
        await redis.expire(limitKey, Math.ceil(windowMs / 1000) * 2)
      }

      if (requestCount > maxRequests) {
        // Log quota/rate-limit exceed metric
        await eventPublisher.publish('partner.events', {
          eventType: 'api.rate.limit.exceeded',
          aggregateId: apiKeyId,
          aggregateType: 'ApiKey',
          organizationId: orgId,
          payload: {
            timestamp: new Date().toISOString(),
            apiKeyId,
            partnerId: req.partnerId,
            limit: maxRequests,
          }
        })
        res.status(429).json({ success: false, error: { code: 'TOO_MANY_REQUESTS', message: 'Rate limit exceeded. Try again later.', statusCode: 429 } })
        return
      }

      // Increment Usage (Quota/Metering Engine)
      const quotaKey = `api-quota:monthly:${apiKeyId}`
      const currentUsage = await redis.incr(quotaKey)
      if (currentUsage === 1) {
        // Set expiry until end of month (approx 30 days)
        await redis.expire(quotaKey, 2592000)
      }

      if (currentUsage > keyData.monthlyQuota) {
        await eventPublisher.publish('partner.events', {
          eventType: 'api.quota.exceeded',
          aggregateId: apiKeyId,
          aggregateType: 'ApiKey',
          organizationId: orgId,
          payload: {
            timestamp: new Date().toISOString(),
            apiKeyId,
            partnerId: req.partnerId,
            monthlyQuota: keyData.monthlyQuota,
            quotaUsed: currentUsage,
          }
        })
        res.status(403).json({ success: false, error: { code: 'QUOTA_EXCEEDED', message: 'Monthly API quota exceeded', statusCode: 403 } })
        return
      }

      // Emit usage metered event asynchronously to Kafka
      await eventPublisher.publish('partner.events', {
        eventType: 'api.usage.metered',
        aggregateId: apiKeyId,
        aggregateType: 'ApiKey',
        organizationId: orgId,
        payload: {
          timestamp: new Date().toISOString(),
          apiKeyId,
          partnerId: req.partnerId,
          quotaUsed: currentUsage,
          monthlyQuota: keyData.monthlyQuota,
          path: req.originalUrl,
          method: req.method,
        }
      }).catch(err => logger.error({ err }, 'Failed to emit usage event'))

      next()
    } catch (err) {
      next(err)
    }
  }

  // Middleware: API Versioning
  const apiVersionMiddleware = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    const requestedVersion = req.headers['x-api-version'] || 'v1.0.0'
    const supportedVersions = ['v1.0.0', 'v2026-06-12']

    if (!supportedVersions.includes(String(requestedVersion))) {
      res.status(400).json({
        success: false,
        error: {
          code: 'UNSUPPORTED_VERSION',
          message: `The API version requested (${requestedVersion}) is unsupported. Supported: ${supportedVersions.join(', ')}`,
          statusCode: 400
        }
      })
      return
    }

    // Publish version release check/audit log
    await eventPublisher.publish('partner.events', {
      eventType: 'api.version.released',
      aggregateId: String(requestedVersion),
      aggregateType: 'ApiVersion',
      organizationId: req.user?.organizationId || 'system',
      payload: {
        timestamp: new Date().toISOString(),
        version: requestedVersion,
        partnerId: req.partnerId,
      }
    }).catch(() => {})

    next()
  }

  // Apply rate limit and version verification to all public endpoints
  router.use(rateLimitAndMeteringMiddleware)
  router.use(apiVersionMiddleware)

  // 1. GET /hotels
  router.get('/hotels', async (req: Request, res: Response, next: NextFunction) => {
    try {
      const organizationId = req.user?.organizationId
      if (!organizationId) {
        throw new BadRequestError('Tenant context is required')
      }

      const hotels = await (db as any).hotel.findMany({
        where: { organizationId, deletedAt: null }
      })

      res.json({ success: true, data: hotels })
    } catch (error) {
      next(error)
    }
  })

  // 2. GET /bookings
  router.get('/bookings', async (req: Request, res: Response, next: NextFunction) => {
    try {
      const organizationId = req.user?.organizationId
      if (!organizationId) {
        throw new BadRequestError('Tenant context is required')
      }

      const bookings = await (db as any).booking.findMany({
        where: { organizationId, deletedAt: null }
      })

      res.json({ success: true, data: bookings })
    } catch (error) {
      next(error)
    }
  })

  // 3. POST /bookings
  router.post('/bookings', async (req: Request, res: Response, next: NextFunction) => {
    try {
      const organizationId = req.user?.organizationId
      const { hotelId, bookingNumber, totalAmount, status, source } = req.body

      if (!hotelId || !bookingNumber || !organizationId) {
        throw new BadRequestError('hotelId, bookingNumber, and organizationId are required')
      }

      // Check tenant isolation on hotel selection
      const hotel = await (db as any).hotel.findUnique({ where: { id: hotelId } })
      if (!hotel) {
        throw new NotFoundError('Hotel not found')
      }
      if (hotel.organizationId !== organizationId) {
        throw new ForbiddenError('Tenant isolation violation')
      }

      const booking = await (db as any).booking.create({
        data: {
          organizationId,
          hotelId,
          bookingNumber,
          totalAmount: totalAmount ? Number(totalAmount) : 0.0,
          status: status || 'CONFIRMED',
          source: source || 'PARTNER_API',
        }
      })

      // Emit event
      await eventPublisher.publish('booking.events', {
        eventType: 'booking.created',
        aggregateId: booking.id,
        aggregateType: 'Booking',
        organizationId,
        payload: {
          timestamp: new Date().toISOString(),
          bookingId: booking.id,
          bookingNumber,
          hotelId,
          totalAmount: Number(booking.totalAmount),
        }
      })

      res.json({ success: true, data: booking })
    } catch (error) {
      next(error)
    }
  })

  // 4. GET /inventory
  router.get('/inventory', async (req: Request, res: Response, next: NextFunction) => {
    try {
      const organizationId = req.user?.organizationId
      const hotelId = req.query['hotelId'] as string

      if (!organizationId || !hotelId) {
        throw new BadRequestError('hotelId query parameter is required')
      }

      // Check tenant scoping
      const hotel = await (db as any).hotel.findUnique({ where: { id: hotelId } })
      if (!hotel || hotel.organizationId !== organizationId) {
        throw new ForbiddenError('Tenant isolation violation')
      }

      const inventory = await (db as any).inventory.findMany({
        where: { hotelId }
      })

      res.json({ success: true, data: inventory })
    } catch (error) {
      next(error)
    }
  })

  return router
}
