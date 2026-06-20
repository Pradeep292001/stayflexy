import { Router, Request, Response, NextFunction } from 'express'
import type { PrismaClient } from '@smartflexi/shared-database'
import type Redis from 'ioredis'
import type { IEventPublisher } from '@smartflexi/shared-events'
import type { Logger } from '@smartflexi/shared-logger'
import { ForbiddenError, BadRequestError, NotFoundError } from '@smartflexi/shared-errors'
import { RecommendationEngine } from './algorithms/RecommendationEngine'
import type { RecommendationStatus, RecommendationType } from './algorithms/RecommendationEngine'
import type { RecommendationConfig } from './config'

export function createRecommendationRouter(
  db: PrismaClient,
  redis: Redis,
  eventPublisher: IEventPublisher,
  logger: Logger,
  config: RecommendationConfig
): Router {
  const router = Router()
  const engine = new RecommendationEngine()

  router.post('/generate', async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { hotelId } = req.body
      if (!hotelId) {
        throw new BadRequestError('hotelId is required')
      }

      // Tenant isolation
      const hotel = await (db as any).hotel.findUnique({ where: { id: hotelId } })
      if (!hotel) {
        throw new NotFoundError('Hotel not found')
      }
      if (!req.user?.isServiceCall && hotel.organizationId !== req.user?.organizationId) {
        throw new ForbiddenError('Tenant isolation violation')
      }

      // Query latest revenue metrics
      const thirtyDaysAgo = new Date()
      thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30)
      const metrics = await (db as any).revenueMetric.findMany({
        where: { hotelId, metricDate: { gte: thirtyDaysAgo } },
        orderBy: { metricDate: 'desc' }
      })

      const avgOccupancy = metrics.length > 0
        ? metrics.reduce((sum: number, m: any) => sum + Number(m.occupancyRate), 0) / metrics.length
        : 0.60
      const avgAdr = metrics.length > 0
        ? metrics.reduce((sum: number, m: any) => sum + Number(m.adr), 0) / metrics.length
        : 100

      // Let's assume occupied rooms and total rooms
      const totalRooms = hotel.totalRooms ?? 10
      const availableRooms = Math.max(1, Math.round(totalRooms * (1 - avgOccupancy)))

      const outputs = engine.generate({
        hotelId,
        organizationId: hotel.organizationId,
        occupancyRate: avgOccupancy,
        averageAdr: avgAdr,
        availableRooms,
        totalRooms,
      })

      // Insert all generated recommendations in DB
      const savedRecommendations = []
      for (const output of outputs) {
        const created = await (db as any).recommendation.create({
          data: {
            organizationId: hotel.organizationId,
            hotelId,
            recommendationType: output.recommendationType,
            recommendationPayload: output.recommendationPayload,
            confidenceScore: output.confidenceScore,
            recommendationStatus: 'PENDING',
            explanation: output.explanation,
            expiresAt: output.expiresAt,
          }
        })
        savedRecommendations.push(created)

        // Publish event to Kafka
        await eventPublisher.publish('recommendation.events', {
          eventType: 'recommendation.generated',
          aggregateId: created.id,
          aggregateType: 'Recommendation',
          organizationId: hotel.organizationId,
          payload: {
            recommendationId: created.id,
            hotelId,
            organizationId: hotel.organizationId,
            type: created.recommendationType,
            confidenceScore: Number(created.confidenceScore),
          }
        })
      }

      // Clear cache for this hotel
      const cacheKeys = await redis.keys(`recommendations:${hotelId}:*`).catch(() => [])
      if (cacheKeys.length > 0) {
        await redis.del(...cacheKeys).catch(() => {})
      }

      res.json({ success: true, data: savedRecommendations })
    } catch (error) {
      next(error)
    }
  })

  router.get('/', async (req: Request, res: Response, next: NextFunction) => {
    try {
      const hotelId = req.query['hotelId'] as string
      const status = req.query['status'] as RecommendationStatus | undefined
      const type = req.query['type'] as RecommendationType | undefined

      if (!hotelId) {
        throw new BadRequestError('hotelId query parameter is required')
      }

      // Tenant isolation
      const hotel = await (db as any).hotel.findUnique({ where: { id: hotelId } })
      if (!hotel) {
        throw new NotFoundError('Hotel not found')
      }
      if (!req.user?.isServiceCall && hotel.organizationId !== req.user?.organizationId) {
        throw new ForbiddenError('Tenant isolation violation')
      }

      const cacheKey = `recommendations:${hotelId}:${status ?? 'ALL'}:${type ?? 'ALL'}`
      
      // Try Redis
      try {
        const cached = await redis.get(cacheKey)
        if (cached) {
          res.json({ success: true, data: JSON.parse(cached) })
          return
        }
      } catch (cacheError) {
        logger.warn({ cacheError }, 'Redis cache fetch failed for recommendations')
      }

      // Fetch from DB
      const whereClause: any = { hotelId }
      if (status) whereClause.recommendationStatus = status
      if (type) whereClause.recommendationType = type

      const recommendations = await (db as any).recommendation.findMany({
        where: whereClause,
        orderBy: { generatedAt: 'desc' },
      })

      // Cache the result
      try {
        await redis.set(cacheKey, JSON.stringify(recommendations), 'EX', config.RECOMMENDATION_CACHE_TTL_SECONDS)
      } catch (cacheError) {
        logger.warn({ cacheError }, 'Redis cache save failed for recommendations')
      }

      res.json({ success: true, data: recommendations })
    } catch (error) {
      next(error)
    }
  })

  router.put('/:id/status', async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { id } = req.params
      const { status } = req.body

      if (!id || !status) {
        throw new BadRequestError('id and status are required')
      }

      const validStatuses = ['PENDING', 'ACCEPTED', 'REJECTED', 'EXPIRED', 'APPLIED']
      if (!validStatuses.includes(status)) {
        throw new BadRequestError(`Invalid status. Must be one of: ${validStatuses.join(', ')}`)
      }

      // Fetch recommendation
      const rec = await (db as any).recommendation.findUnique({ where: { id } })
      if (!rec) {
        throw new NotFoundError('Recommendation not found')
      }

      // Tenant isolation
      if (!req.user?.isServiceCall && rec.organizationId !== req.user?.organizationId) {
        throw new ForbiddenError('Tenant isolation violation')
      }

      // Update status
      const updated = await (db as any).recommendation.update({
        where: { id },
        data: { recommendationStatus: status }
      })

      // Invalidate cache
      const cacheKeys = await redis.keys(`recommendations:${rec.hotelId}:*`).catch(() => [])
      if (cacheKeys.length > 0) {
        await redis.del(...cacheKeys).catch(() => {})
      }

      // Emit event
      await eventPublisher.publish('model.events', {
        eventType: 'model.updated',
        aggregateId: id,
        aggregateType: 'RecommendationModel',
        organizationId: rec.organizationId,
        payload: {
          modelId: id,
          modelType: 'RECOMMENDATION',
          action: 'STATUS_UPDATE',
          status: status,
        }
      })

      res.json({ success: true, data: updated })
    } catch (error) {
      next(error)
    }
  })

  return router
}
