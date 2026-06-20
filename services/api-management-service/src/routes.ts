import { Router, Request, Response, NextFunction } from 'express'
import type { PrismaClient } from '@smartflexi/shared-database'
import type Redis from 'ioredis'
import type { IEventPublisher } from '@smartflexi/shared-events'
import type { Logger } from '@smartflexi/shared-logger'
import { ForbiddenError, BadRequestError, NotFoundError } from '@smartflexi/shared-errors'
import { randomBytes, createHmac } from 'crypto'

export function createApiManagementRouter(
  db: PrismaClient,
  redis: Redis,
  eventPublisher: IEventPublisher,
  logger: Logger
): Router {
  const router = Router()

  // 1. Create a new API Key for a partner
  router.post('/api-keys', async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { partnerId, rateLimitWindowMs, rateLimitMaxRequests, monthlyQuota, expiresAt } = req.body
      const organizationId = req.user?.organizationId

      if (!partnerId || !organizationId) {
        throw new BadRequestError('partnerId and organizationId are required')
      }

      // Check if partner exists and belongs to the same organization
      const partner = await (db as any).partner.findUnique({ where: { id: partnerId } })
      if (!partner) {
        throw new NotFoundError('Partner profile not found')
      }
      if (partner.organizationId !== organizationId) {
        throw new ForbiddenError('Tenant isolation violation')
      }

      // Generate API key: sf_part_<random_16_chars>.<random_32_chars>
      const prefix = `sf_part_${randomBytes(8).toString('hex')}`
      const secret = randomBytes(24).toString('hex')
      const rawKey = `${prefix}.${secret}`

      // Hash the key for secure storage
      const keyHash = createHmac('sha256', process.env['JWT_SECRET'] || 'db-key-salt').update(rawKey).digest('hex')

      const apiKeyRecord = await (db as any).apiKey.create({
        data: {
          organizationId,
          partnerId,
          keyPrefix: prefix,
          keyHash,
          status: 'ACTIVE',
          rateLimitWindowMs: rateLimitWindowMs ? parseInt(rateLimitWindowMs, 10) : 60000,
          rateLimitMaxRequests: rateLimitMaxRequests ? parseInt(rateLimitMaxRequests, 10) : 100,
          monthlyQuota: monthlyQuota ? parseInt(monthlyQuota, 10) : 100000,
          expiresAt: expiresAt ? new Date(expiresAt) : null,
        }
      })

      // Emit key created event
      await eventPublisher.publish('partner.events', {
        eventType: 'api.key.created',
        aggregateId: apiKeyRecord.id,
        aggregateType: 'ApiKey',
        organizationId,
        payload: {
          timestamp: new Date().toISOString(),
          apiKeyId: apiKeyRecord.id,
          partnerId,
          keyPrefix: prefix,
        }
      })

      res.json({
        success: true,
        data: {
          id: apiKeyRecord.id,
          partnerId: apiKeyRecord.partnerId,
          keyPrefix: apiKeyRecord.keyPrefix,
          expiresAt: apiKeyRecord.expiresAt,
          apiKey: rawKey, // Sent once upon creation
        }
      })
    } catch (error) {
      next(error)
    }
  })

  // 2. Validate and increment usage for an API Key
  router.post('/api-keys/validate', async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { apiKey } = req.body
      if (!apiKey) {
        throw new BadRequestError('apiKey body parameter is required')
      }

      // We hash the incoming key for database lookup comparison to avoid clear-text database exposure
      const keyHash = createHmac('sha256', process.env['JWT_SECRET'] || 'db-key-salt').update(String(apiKey)).digest('hex')

      const record = await (db as any).apiKey.findUnique({
        where: { keyHash },
        include: { partner: true }
      })

      if (!record) {
        throw new UnauthorizedError('Invalid API Key')
      }

      if (record.status !== 'ACTIVE' || record.partner.status !== 'ACTIVE') {
        throw new ForbiddenError('Suspended API Key or Partner')
      }

      if (record.expiresAt && new Date(record.expiresAt).getTime() < Date.now()) {
        throw new ForbiddenError('Expired API Key')
      }

      // Quota checking & incrementing (Quota Engine)
      const currentQuotaUsed = record.quotaUsed
      if (currentQuotaUsed >= record.monthlyQuota) {
        // Mark key revoked or expired if quota exceeded
        await (db as any).apiKey.update({
          where: { id: record.id },
          data: { status: 'EXPIRED' }
        })

        // Emit quota exceeded event
        await eventPublisher.publish('partner.events', {
          eventType: 'api.quota.exceeded',
          aggregateId: record.id,
          aggregateType: 'ApiKey',
          organizationId: record.organizationId,
          payload: {
            timestamp: new Date().toISOString(),
            apiKeyId: record.id,
            partnerId: record.partnerId,
            monthlyQuota: record.monthlyQuota,
            quotaUsed: currentQuotaUsed,
          }
        })

        throw new ForbiddenError('Monthly API quota exceeded')
      }

      // Increment quota used in DB
      const updated = await (db as any).apiKey.update({
        where: { id: record.id },
        data: { quotaUsed: { increment: 1 } }
      })

      // Emit usage metering event
      await eventPublisher.publish('partner.events', {
        eventType: 'api.usage.metered',
        aggregateId: record.id,
        aggregateType: 'ApiKey',
        organizationId: record.organizationId,
        payload: {
          timestamp: new Date().toISOString(),
          apiKeyId: record.id,
          partnerId: record.partnerId,
          quotaUsed: updated.quotaUsed,
          monthlyQuota: record.monthlyQuota,
        }
      })

      res.json({
        success: true,
        data: {
          valid: true,
          apiKeyId: record.id,
          partnerId: record.partnerId,
          organizationId: record.organizationId,
          rateLimitWindowMs: record.rateLimitWindowMs,
          rateLimitMaxRequests: record.rateLimitMaxRequests,
          quotaUsed: updated.quotaUsed,
          monthlyQuota: record.monthlyQuota,
        }
      })
    } catch (error) {
      next(error)
    }
  })

  // 3. Revoke an API Key
  router.post('/api-keys/:id/revoke', async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { id } = req.params
      const organizationId = req.user?.organizationId

      const record = await (db as any).apiKey.findUnique({ where: { id } })
      if (!record) {
        throw new NotFoundError('API Key not found')
      }

      if (record.organizationId !== organizationId) {
        throw new ForbiddenError('Tenant isolation violation')
      }

      const updated = await (db as any).apiKey.update({
        where: { id },
        data: { status: 'REVOKED' }
      })

      // Invalidate cache in Redis
      const cacheKeys = await redis.keys(`api-key:cache:*`).catch(() => [])
      for (const ck of cacheKeys) {
        const cachedStr = await redis.get(ck)
        if (cachedStr) {
          const keyData = JSON.parse(cachedStr)
          if (keyData.id === id) {
            await redis.del(ck)
          }
        }
      }

      res.json({
        success: true,
        message: 'API Key revoked successfully',
        data: { id: updated.id, status: updated.status }
      })
    } catch (error) {
      next(error)
    }
  })

  // Helper nested helper class to handle UnauthorizedError
  class UnauthorizedError extends Error {
    statusCode = 401
    code = 'UNAUTHORIZED'
    constructor(msg: string) {
      super(msg)
    }
  }

  return router
}
