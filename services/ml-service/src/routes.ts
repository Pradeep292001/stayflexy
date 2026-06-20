import { Router, Request, Response, NextFunction } from 'express'
import type { PrismaClient } from '@smartflexi/shared-database'
import type Redis from 'ioredis'
import type { IEventPublisher } from '@smartflexi/shared-events'
import type { Logger } from '@smartflexi/shared-logger'
import { ForbiddenError, BadRequestError, NotFoundError } from '@smartflexi/shared-errors'
import { CustomerSegmentation } from './algorithms/CustomerSegmentation'
import { AnomalyDetector } from './algorithms/AnomalyDetector'
import { LLMCommandParser } from './algorithms/LLMCommandParser'
import type { MLConfig } from './config'

export function createMLRouter(
  db: PrismaClient,
  redis: Redis,
  eventPublisher: IEventPublisher,
  logger: Logger,
  config: MLConfig
): Router {
  const router = Router()
  const segmentationEngine = new CustomerSegmentation()
  const anomalyEngine = new AnomalyDetector()
  const commandEngine = new LLMCommandParser()

  router.post('/segmentation', async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { guestId, organizationId, bookingCount, totalSpend, cancellationCount } = req.body

      if (!guestId || !organizationId) {
        throw new BadRequestError('guestId and organizationId are required')
      }

      // Tenant isolation
      if (!req.user?.isServiceCall && req.user?.organizationId !== organizationId) {
        throw new ForbiddenError('Tenant isolation violation')
      }

      const cacheKey = `ml:segmentation:${organizationId}:${guestId}`
      
      // Try cache
      try {
        const cached = await redis.get(cacheKey)
        if (cached) {
          res.json({ success: true, data: JSON.parse(cached) })
          return
        }
      } catch (cacheError) {
        logger.warn({ cacheError }, 'Redis cache fetch failed for segmentation')
      }

      let finalBookingCount = bookingCount
      let finalTotalSpend = totalSpend
      let finalCancellationCount = cancellationCount

      // If stats are not provided, query the database dynamically
      if (finalBookingCount === undefined || finalTotalSpend === undefined || finalCancellationCount === undefined) {
        const bookings = await (db as any).booking.findMany({
          where: {
            organizationId,
            guests: {
              some: { id: guestId }
            }
          },
          select: {
            status: true,
            totalAmount: true
          }
        })

        if (finalBookingCount === undefined) {
          finalBookingCount = bookings.filter((b: any) => b.status === 'CHECKED_OUT' || b.status === 'CHECKED_IN').length
        }
        if (finalCancellationCount === undefined) {
          finalCancellationCount = bookings.filter((b: any) => b.status === 'CANCELLED' || b.status === 'NO_SHOW').length
        }
        if (finalTotalSpend === undefined) {
          finalTotalSpend = bookings
            .filter((b: any) => b.status === 'CHECKED_OUT')
            .reduce((sum: number, b: any) => sum + Number(b.totalAmount), 0)
        }
      }

      const segmentResult = segmentationEngine.segment({
        guestId,
        organizationId,
        bookingCount: finalBookingCount,
        totalSpend: finalTotalSpend,
        cancellationCount: finalCancellationCount,
      })

      // Store in cache
      try {
        await redis.set(cacheKey, JSON.stringify(segmentResult), 'EX', config.ML_CACHE_TTL_SECONDS)
      } catch (cacheError) {
        logger.warn({ cacheError }, 'Redis cache save failed for segmentation')
      }

      // Emit event
      await eventPublisher.publish('prediction.events', {
        eventType: 'prediction.completed',
        aggregateId: guestId,
        aggregateType: 'CustomerSegment',
        organizationId,
        payload: {
          predictionType: 'CUSTOMER_SEGMENTATION',
          guestId,
          segment: segmentResult.segment,
          confidenceScore: segmentResult.confidenceScore,
        }
      })

      res.json({ success: true, data: segmentResult })
    } catch (error) {
      next(error)
    }
  })

  router.post('/anomaly/detect', async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { hotelId, eventType, payload } = req.body

      if (!hotelId || !eventType || !payload) {
        throw new BadRequestError('hotelId, eventType, and payload are required')
      }

      // Tenant isolation
      const hotel = await (db as any).hotel.findUnique({ where: { id: hotelId } })
      if (!hotel) {
        throw new NotFoundError('Hotel not found')
      }
      if (!req.user?.isServiceCall && hotel.organizationId !== req.user?.organizationId) {
        throw new ForbiddenError('Tenant isolation violation')
      }

      const detection = anomalyEngine.detect({
        hotelId,
        organizationId: hotel.organizationId,
        eventType,
        payload,
      })

      if (detection.isAnomaly) {
        // Save to DB
        await (db as any).anomalyDetection.create({
          data: {
            organizationId: hotel.organizationId,
            hotelId,
            anomalyType: detection.anomalyType,
            anomalyPayload: detection.details,
            riskScore: detection.riskScore,
            detectedAt: new Date(),
          }
        })

        // Publish event to Kafka if risk score is high
        if (detection.riskScore >= 0.7) {
          await eventPublisher.publish('anomaly.events', {
            eventType: 'anomaly.detected',
            aggregateId: hotelId,
            aggregateType: 'Anomaly',
            organizationId: hotel.organizationId,
            payload: {
              hotelId,
              organizationId: hotel.organizationId,
              anomalyType: detection.anomalyType,
              riskScore: detection.riskScore,
              explanation: detection.explanation,
            }
          })
        }
      }

      res.json({ success: true, data: detection })
    } catch (error) {
      next(error)
    }
  })

  router.post('/parse-command', async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { command } = req.body
      if (!command) {
        throw new BadRequestError('command is required')
      }

      const parsed = commandEngine.parse(command)
      res.json({ success: true, data: parsed })
    } catch (error) {
      next(error)
    }
  })

  return router
}
