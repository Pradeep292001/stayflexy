import { Router, Request, Response, NextFunction } from 'express'
import type { PrismaClient } from '@smartflexi/shared-database'
import type Redis from 'ioredis'
import type { IEventPublisher } from '@smartflexi/shared-events'
import type { Logger } from '@smartflexi/shared-logger'
import { ForbiddenError, BadRequestError, NotFoundError } from '@smartflexi/shared-errors'
import { randomBytes } from 'crypto'

export function createDeveloperRouter(
  db: PrismaClient,
  redis: Redis,
  eventPublisher: IEventPublisher,
  logger: Logger
): Router {
  const router = Router()

  // 1. Register a new developer partner
  router.post('/partners/register', async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { companyName, developerEmail } = req.body
      const organizationId = req.user?.organizationId

      if (!companyName || !developerEmail || !organizationId) {
        throw new BadRequestError('companyName and developerEmail are required')
      }

      const partner = await (db as any).partner.create({
        data: {
          organizationId,
          companyName,
          developerEmail,
          status: 'ACTIVE',
        }
      })

      // Emit partner registered event
      await eventPublisher.publish('partner.events', {
        eventType: 'partner.registered',
        aggregateId: partner.id,
        aggregateType: 'Partner',
        organizationId,
        payload: {
          timestamp: new Date().toISOString(),
          partnerId: partner.id,
          companyName,
          developerEmail,
        }
      })

      res.json({ success: true, data: partner })
    } catch (error) {
      next(error)
    }
  })

  // 2. Suspend a partner profile
  router.post('/partners/:id/suspend', async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { id } = req.params
      const organizationId = req.user?.organizationId

      const partner = await (db as any).partner.findUnique({ where: { id } })
      if (!partner) {
        throw new NotFoundError('Partner not found')
      }

      if (partner.organizationId !== organizationId) {
        throw new ForbiddenError('Tenant isolation violation')
      }

      const updated = await (db as any).partner.update({
        where: { id },
        data: { status: 'SUSPENDED' }
      })

      // Suspend all active API Keys associated with the partner
      await (db as any).apiKey.updateMany({
        where: { partnerId: id },
        data: { status: 'REVOKED' }
      })

      // Invalidate API keys caches in Redis
      const keys = await redis.keys('api-key:cache:*').catch(() => [])
      if (keys.length > 0) {
        await redis.del(...keys).catch(() => {})
      }

      res.json({ success: true, message: 'Partner profile suspended successfully', data: updated })
    } catch (error) {
      next(error)
    }
  })

  // 3. Create a Webhook Subscription
  router.post('/webhooks/subscriptions', async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { partnerId, targetUrl, eventTypes } = req.body
      const organizationId = req.user?.organizationId

      if (!partnerId || !targetUrl || !eventTypes || !Array.isArray(eventTypes)) {
        throw new BadRequestError('partnerId, targetUrl, and eventTypes array are required')
      }

      const partner = await (db as any).partner.findUnique({ where: { id: partnerId } })
      if (!partner) {
        throw new NotFoundError('Partner profile not found')
      }
      if (partner.organizationId !== organizationId) {
        throw new ForbiddenError('Tenant isolation violation')
      }

      // Generate a unique signing key for webhook HMAC signatures
      const secretKey = `whsec_${randomBytes(24).toString('hex')}`

      const subscription = await (db as any).webhookSubscription.create({
        data: {
          organizationId,
          partnerId,
          targetUrl,
          secretKey,
          eventTypes,
          status: 'ACTIVE',
        }
      })

      res.json({ success: true, data: subscription })
    } catch (error) {
      next(error)
    }
  })

  // 4. List Webhook Subscriptions for an organization
  router.get('/webhooks/subscriptions', async (req: Request, res: Response, next: NextFunction) => {
    try {
      const organizationId = req.user?.organizationId
      if (!organizationId) {
        throw new BadRequestError('organizationId context is required')
      }

      const subscriptions = await (db as any).webhookSubscription.findMany({
        where: { organizationId, status: 'ACTIVE' },
        include: { partner: true }
      })

      res.json({ success: true, data: subscriptions })
    } catch (error) {
      next(error)
    }
  })

  // 5. Delete a Webhook Subscription
  router.delete('/webhooks/subscriptions/:id', async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { id } = req.params
      const organizationId = req.user?.organizationId

      const record = await (db as any).webhookSubscription.findUnique({ where: { id } })
      if (!record) {
        throw new NotFoundError('Webhook subscription not found')
      }

      if (record.organizationId !== organizationId) {
        throw new ForbiddenError('Tenant isolation violation')
      }

      await (db as any).webhookSubscription.update({
        where: { id },
        data: { status: 'INACTIVE' }
      })

      res.json({ success: true, message: 'Webhook subscription deactivated' })
    } catch (error) {
      next(error)
    }
  })

  // 6. View Webhook Deliveries
  router.get('/webhooks/deliveries', async (req: Request, res: Response, next: NextFunction) => {
    try {
      const organizationId = req.user?.organizationId
      if (!organizationId) {
        throw new BadRequestError('organizationId context is required')
      }

      const logs = await (db as any).webhookDeliveryLog.findMany({
        where: { organizationId },
        orderBy: { attemptedAt: 'desc' },
        take: 100
      })

      res.json({ success: true, data: logs })
    } catch (error) {
      next(error)
    }
  })

  return router
}
