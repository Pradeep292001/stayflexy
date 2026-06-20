import { Router, Request, Response, NextFunction } from 'express'
import type { PrismaClient } from '@smartflexi/shared-database'
import type Redis from 'ioredis'
import type { IEventPublisher } from '@smartflexi/shared-events'
import type { Logger } from '@smartflexi/shared-logger'
import { ForbiddenError, BadRequestError } from '@smartflexi/shared-errors'
import { SearchIndex } from './indexing/SearchIndex'
import type { SearchFilters, SearchSort } from './indexing/SearchIndex'

export function createSearchRouter(
  db: PrismaClient,
  redis: Redis,
  eventPublisher: IEventPublisher,
  logger: Logger
): Router {
  const router = Router()
  const searchIndex = new SearchIndex(db, redis, logger)

  router.get('/hotels', async (req: Request, res: Response, next: NextFunction) => {
    try {
      const organizationId = (req.query['organizationId'] as string) || req.user?.organizationId
      const city = req.query['city'] as string
      const query = req.query['query'] as string
      
      const page = Math.max(1, parseInt(String(req.query['page'] ?? '1'), 10))
      const limit = Math.min(100, Math.max(1, parseInt(String(req.query['limit'] ?? '20'), 10)))
      
      const sortBy = (req.query['sortBy'] as 'createdAt') || 'createdAt'
      const sortOrder = (req.query['sortOrder'] as 'asc' | 'desc') || 'desc'

      if (!organizationId) {
        throw new BadRequestError('organizationId is required')
      }

      // Tenant isolation
      if (!req.user?.isServiceCall && req.user?.organizationId !== organizationId) {
        throw new ForbiddenError('Tenant isolation violation')
      }

      const cacheKey = `search:cache:hotels:${organizationId}:${city ?? 'ALL'}:${query ?? 'ALL'}:${page}:${limit}:${sortBy}:${sortOrder}`
      
      // Try Cache
      try {
        const cached = await redis.get(cacheKey)
        if (cached) {
          res.json({ success: true, data: JSON.parse(cached) })
          return
        }
      } catch (cacheError) {
        logger.warn({ cacheError }, 'Redis cache fetch failed for hotel search')
      }

      const filters: SearchFilters = { organizationId, city, query }
      const sort: SearchSort = { field: sortBy, order: sortOrder }
      const results = await searchIndex.searchHotels(filters, sort, { page, limit })

      // Cache Results
      try {
        await redis.set(cacheKey, JSON.stringify(results), 'EX', 300)
      } catch (cacheError) {
        logger.warn({ cacheError }, 'Redis cache save failed for hotel search')
      }

      res.json({ success: true, data: results })
    } catch (error) {
      next(error)
    }
  })

  router.get('/bookings', async (req: Request, res: Response, next: NextFunction) => {
    try {
      const organizationId = (req.query['organizationId'] as string) || req.user?.organizationId
      const hotelId = req.query['hotelId'] as string
      const status = req.query['status'] as string
      const query = req.query['query'] as string

      const page = Math.max(1, parseInt(String(req.query['page'] ?? '1'), 10))
      const limit = Math.min(100, Math.max(1, parseInt(String(req.query['limit'] ?? '20'), 10)))
      
      const sortBy = (req.query['sortBy'] as 'createdAt') || 'createdAt'
      const sortOrder = (req.query['sortOrder'] as 'asc' | 'desc') || 'desc'

      if (!organizationId) {
        throw new BadRequestError('organizationId is required')
      }

      // Tenant isolation
      if (!req.user?.isServiceCall && req.user?.organizationId !== organizationId) {
        throw new ForbiddenError('Tenant isolation violation')
      }

      const filters: SearchFilters = { organizationId, hotelId, status, query }
      const sort: SearchSort = { field: sortBy, order: sortOrder }
      const results = await searchIndex.searchBookings(filters, sort, { page, limit })

      res.json({ success: true, data: results })
    } catch (error) {
      next(error)
    }
  })

  router.get('/autocomplete', async (req: Request, res: Response, next: NextFunction) => {
    try {
      const prefix = req.query['prefix'] as string
      const type = req.query['type'] as 'hotel' | 'booking' | 'guest'

      if (!prefix || !type) {
        throw new BadRequestError('prefix and type query parameters are required')
      }

      const results = await searchIndex.autocomplete(prefix, type)
      res.json({ success: true, data: results })
    } catch (error) {
      next(error)
    }
  })

  router.post('/rebuild-index', async (req: Request, res: Response, next: NextFunction) => {
    try {
      // Rebuild index
      await searchIndex.rebuildIndex()

      // Publish event
      await eventPublisher.publish('search.events', {
        eventType: 'search.rebuilt',
        aggregateId: 'all',
        aggregateType: 'SearchIndex',
        organizationId: req.user?.organizationId || 'system',
        payload: {
          timestamp: new Date().toISOString(),
          status: 'SUCCESS',
        }
      })

      res.json({ success: true, message: 'Search index rebuilt successfully' })
    } catch (error) {
      next(error)
    }
  })

  return router
}
