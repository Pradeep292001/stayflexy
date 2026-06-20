import { Router, Request, Response, NextFunction } from 'express'
import type { PrismaClient } from '@smartflexi/shared-database'
import type Redis from 'ioredis'
import type { IEventPublisher } from '@smartflexi/shared-events'
import type { Logger } from '@smartflexi/shared-logger'
import { ForbiddenError, BadRequestError } from '@smartflexi/shared-errors'
import { DiscoveryEngine } from './discovery/DiscoveryEngine'
import type { DiscoveryFilters } from './discovery/DiscoveryEngine'

export function createDiscoveryRouter(
  db: PrismaClient,
  redis: Redis,
  eventPublisher: IEventPublisher,
  logger: Logger
): Router {
  const router = Router()
  const engine = new DiscoveryEngine(db, redis, logger)

  router.get('/hotels', async (req: Request, res: Response, next: NextFunction) => {
    try {
      const organizationId = (req.query['organizationId'] as string) || req.user?.organizationId
      const city = req.query['city'] as string
      const category = req.query['category'] as string
      const starRating = req.query['starRating'] ? parseInt(String(req.query['starRating']), 10) : undefined
      const minConfidence = req.query['minConfidence'] ? parseFloat(String(req.query['minConfidence'])) : undefined
      const recommendationType = req.query['recommendationType'] as string
      
      const lat = req.query['lat'] ? parseFloat(String(req.query['lat'])) : undefined
      const lng = req.query['lng'] ? parseFloat(String(req.query['lng'])) : undefined
      const radiusKm = req.query['radiusKm'] ? parseFloat(String(req.query['radiusKm'])) : undefined

      const page = Math.max(1, parseInt(String(req.query['page'] ?? '1'), 10))
      const limit = Math.min(100, Math.max(1, parseInt(String(req.query['limit'] ?? '20'), 10)))

      if (!organizationId) {
        throw new BadRequestError('organizationId is required')
      }

      // Tenant isolation
      if (!req.user?.isServiceCall && req.user?.organizationId !== organizationId) {
        throw new ForbiddenError('Tenant isolation violation')
      }

      const filters: DiscoveryFilters = {
        organizationId,
        city,
        category,
        starRating,
        minConfidence,
        recommendationType,
        lat,
        lng,
        radiusKm,
      }

      const results = await engine.discoverHotels(filters, { page, limit })
      res.json({ success: true, data: results })
    } catch (error) {
      next(error)
    }
  })

  router.get('/rooms', async (req: Request, res: Response, next: NextFunction) => {
    try {
      const hotelId = req.query['hotelId'] as string
      const roomTypeSlug = req.query['roomTypeSlug'] as string
      const maxPrice = req.query['maxPrice'] ? parseFloat(String(req.query['maxPrice'])) : undefined
      const page = Math.max(1, parseInt(String(req.query['page'] ?? '1'), 10))
      const limit = Math.min(100, Math.max(1, parseInt(String(req.query['limit'] ?? '20'), 10)))

      if (!hotelId) {
        throw new BadRequestError('hotelId is required')
      }

      // Tenant isolation verification
      const hotel = await (db as any).hotel.findUnique({ where: { id: hotelId } })
      if (!hotel) {
        throw new BadRequestError('Hotel not found')
      }
      if (!req.user?.isServiceCall && hotel.organizationId !== req.user?.organizationId) {
        throw new ForbiddenError('Tenant isolation violation')
      }

      const results = await engine.discoverRooms({ hotelId, roomTypeSlug, maxPrice }, { page, limit })
      res.json({ success: true, data: results })
    } catch (error) {
      next(error)
    }
  })

  // Prepare and validate geographical query coordinates
  router.get('/geo-search-prep', (req: Request, res: Response, next: NextFunction) => {
    try {
      const lat = parseFloat(String(req.query['lat']))
      const lng = parseFloat(String(req.query['lng']))
      const radiusKm = parseFloat(String(req.query['radiusKm'] ?? '10'))

      if (isNaN(lat) || isNaN(lng)) {
        throw new BadRequestError('lat and lng are required and must be numeric')
      }

      if (lat < -90 || lat > 90 || lng < -180 || lng > 180) {
        throw new BadRequestError('Invalid coordinates coordinates range')
      }

      // Geo boundary bounding box calculations
      const kmPerDegreeLat = 111.0
      const kmPerDegreeLng = 111.32 * Math.cos(lat * (Math.PI / 180))

      const deltaLat = radiusKm / kmPerDegreeLat
      const deltaLng = radiusKm / kmPerDegreeLng

      const boundingBox = {
        minLat: lat - deltaLat,
        maxLat: lat + deltaLat,
        minLng: lng - deltaLng,
        maxLng: lng + deltaLng,
      }

      res.json({
        success: true,
        data: {
          input: { lat, lng, radiusKm },
          boundingBox,
          recommendedDistanceMetric: 'Haversine',
        }
      })
    } catch (error) {
      next(error)
    }
  })

  return router
}
