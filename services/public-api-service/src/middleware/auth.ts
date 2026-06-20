import type { Request, Response, NextFunction } from 'express'
import { UnauthorizedError, ForbiddenError } from '@smartflexi/shared-errors'
import { getPrismaClient } from '@smartflexi/shared-database'
import type { AuthUser } from '@smartflexi/shared-types'
import { createHmac, timingSafeEqual } from 'crypto'
import Redis from 'ioredis'

declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace Express {
    interface Request {
      user?: AuthUser
      partnerId?: string
      apiKeyId?: string
    }
  }
}

export function createPublicAuthMiddleware(redis: Redis) {
  const db = getPrismaClient()

  return async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    const serviceKey = req.headers['x-service-key']
    const configuredServiceKey = process.env['SERVICE_KEY']

    // 1. Service-to-service path
    if (serviceKey && configuredServiceKey && serviceKey === configuredServiceKey) {
      req.user = {
        userId: 'service',
        organizationId: req.headers['x-organization-id'] ? String(req.headers['x-organization-id']) : null,
        primaryRole: 'SERVICE',
        correlationId: String(req.headers['x-correlation-id'] ?? ''),
        isServiceCall: true,
      }
      next()
      return
    }

    const apiKey = req.headers['x-api-key']
    if (!apiKey) {
      const err = new UnauthorizedError('Missing X-API-Key header')
      res.status(err.statusCode).json({ success: false, error: { code: err.code, message: err.message, statusCode: err.statusCode } })
      return
    }

    const keyStr = String(apiKey)
    const prefix = keyStr.split('.')[0] || ''

    try {
      // 2. Fetch key from cache or DB
      const cacheKey = `api-key:cache:${keyStr}`
      let cachedData = await redis.get(cacheKey)
      let keyData: any

      if (cachedData) {
        keyData = JSON.parse(cachedData)
      } else {
        // Query database
        // We hash the incoming key for database lookup comparison to avoid clear-text database exposure
        const keyHash = createHmac('sha256', process.env['JWT_SECRET'] || 'db-key-salt').update(keyStr).digest('hex')
        const apiKeyRecord = await (db as any).apiKey.findUnique({
          where: { keyHash },
          include: { partner: true }
        })

        if (!apiKeyRecord) {
          const err = new UnauthorizedError('Invalid API Key')
          res.status(err.statusCode).json({ success: false, error: { code: err.code, message: err.message, statusCode: err.statusCode } })
          return
        }

        keyData = {
          id: apiKeyRecord.id,
          organizationId: apiKeyRecord.organizationId,
          partnerId: apiKeyRecord.partnerId,
          status: apiKeyRecord.status,
          expiresAt: apiKeyRecord.expiresAt,
          partnerStatus: apiKeyRecord.partner.status,
          rateLimitWindowMs: apiKeyRecord.rateLimitWindowMs,
          rateLimitMaxRequests: apiKeyRecord.rateLimitMaxRequests,
          monthlyQuota: apiKeyRecord.monthlyQuota,
          quotaUsed: apiKeyRecord.quotaUsed,
          // Fetch one signature secret from webhook subscriptions or use static seed for request signing
          secretKey: apiKeyRecord.id, // we can use apiKeyRecord.id or generate a signing key
        }

        // Cache the key for 60s
        await redis.set(cacheKey, JSON.stringify(keyData), 'EX', 60)
      }

      // 3. Status checks
      if (keyData.status !== 'ACTIVE' || keyData.partnerStatus !== 'ACTIVE') {
        const err = new ForbiddenError('API Key or Partner account is suspended or revoked')
        res.status(err.statusCode).json({ success: false, error: { code: err.code, message: err.message, statusCode: err.statusCode } })
        return
      }

      if (keyData.expiresAt && new Date(keyData.expiresAt).getTime() < Date.now()) {
        const err = new UnauthorizedError('API Key has expired')
        res.status(err.statusCode).json({ success: false, error: { code: err.code, message: err.message, statusCode: err.statusCode } })
        return
      }

      // 4. Request Signing & Replay Attack Prevention
      const signature = req.headers['x-signature']
      const timestamp = req.headers['x-timestamp']

      if (process.env['REQUIRE_SIGNING'] === 'true') {
        if (!signature || !timestamp) {
          const err = new UnauthorizedError('Missing X-Signature or X-Timestamp headers')
          res.status(err.statusCode).json({ success: false, error: { code: err.code, message: err.message, statusCode: err.statusCode } })
          return
        }

        // Freshness check (5-minute window)
        const requestTime = parseInt(String(timestamp), 10)
        if (isNaN(requestTime) || Math.abs(Date.now() - requestTime) > 300000) {
          const err = new UnauthorizedError('Request timestamp expired (replay attack prevention)')
          res.status(err.statusCode).json({ success: false, error: { code: err.code, message: err.message, statusCode: err.statusCode } })
          return
        }

        // HMAC verification
        const rawBody = req.body && Object.keys(req.body).length > 0 ? JSON.stringify(req.body) : ''
        const signaturePayload = `${timestamp}.${req.method}.${req.originalUrl}.${rawBody}`
        const expectedSignature = createHmac('sha256', keyData.secretKey)
          .update(signaturePayload)
          .digest('hex')

        const sigBuffer = Buffer.from(String(signature))
        const expectedBuffer = Buffer.from(expectedSignature)

        if (sigBuffer.length !== expectedBuffer.length || !timingSafeEqual(sigBuffer, expectedBuffer)) {
          const err = new UnauthorizedError('Invalid signature (HMAC validation failed)')
          res.status(err.statusCode).json({ success: false, error: { code: err.code, message: err.message, statusCode: err.statusCode } })
          return
        }
      }

      // Inject Auth Context scoped to the partner's tenant
      req.user = {
        userId: keyData.partnerId,
        organizationId: keyData.organizationId,
        primaryRole: 'PARTNER',
        correlationId: String(req.headers['x-correlation-id'] ?? ''),
        isServiceCall: false,
      }
      req.partnerId = keyData.partnerId
      req.apiKeyId = keyData.id

      next()
    } catch (error) {
      next(error)
    }
  }
}
