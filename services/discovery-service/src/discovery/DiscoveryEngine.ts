import type { PrismaClient } from '@smartflexi/shared-database'
import type Redis from 'ioredis'
import type { Logger } from '@smartflexi/shared-logger'

export interface DiscoveryFilters {
  organizationId: string
  city?: string
  starRating?: number
  category?: string
  minConfidence?: number
  recommendationType?: string
  lat?: number
  lng?: number
  radiusKm?: number
}

export interface PaginationParams {
  page: number
  limit: number
}

export class DiscoveryEngine {
  constructor(
    private readonly db: PrismaClient,
    private readonly redis: Redis,
    private readonly logger: Logger
  ) {}

  async discoverHotels(filters: DiscoveryFilters, pagination: PaginationParams): Promise<any[]> {
    const cacheKey = `discovery:cache:hotels:${filters.organizationId}:${filters.city ?? 'ALL'}:${filters.starRating ?? 'ALL'}:${filters.category ?? 'ALL'}:${filters.minConfidence ?? 'ALL'}:${filters.recommendationType ?? 'ALL'}:${filters.lat ?? 'ALL'}:${filters.lng ?? 'ALL'}:${filters.radiusKm ?? 'ALL'}:${pagination.page}:${pagination.limit}`
    
    try {
      const cached = await this.redis.get(cacheKey)
      if (cached) {
        return JSON.parse(cached)
      }
    } catch (err) {
      this.logger.warn({ err }, 'Redis discovery cache fetch failed')
    }

    // DB Query: Fetch all candidate hotels for the organization
    const dbWhere: any = {
      organizationId: filters.organizationId,
      status: 'ACTIVE',
      deletedAt: null,
    }
    if (filters.city) {
      dbWhere.city = { equals: filters.city, mode: 'insensitive' }
    }
    if (filters.starRating) {
      dbWhere.starRating = { gte: filters.starRating }
    }
    if (filters.category) {
      dbWhere.category = filters.category
    }

    const hotels = await (this.db as any).hotel.findMany({
      where: dbWhere,
      include: {
        recommendations: {
          where: {
            recommendationStatus: 'PENDING',
            expiresAt: { gte: new Date() },
          }
        },
        revenueMetrics: {
          take: 5,
          orderBy: { metricDate: 'desc' }
        }
      }
    })

    // Filter by Geo Location if requested
    let candidates = hotels
    if (filters.lat !== undefined && filters.lng !== undefined && filters.radiusKm !== undefined) {
      candidates = hotels.filter((h: any) => {
        if (!h.latitude || !h.longitude) return false
        const dist = this.calculateHaversineDistance(
          Number(filters.lat),
          Number(filters.lng),
          Number(h.latitude),
          Number(h.longitude)
        )
        return dist <= (filters.radiusKm ?? 10)
      })
    }

    // Filter by Recommendations if specified
    if (filters.recommendationType || filters.minConfidence !== undefined) {
      candidates = candidates.filter((h: any) => {
        return h.recommendations.some((r: any) => {
          const typeMatch = !filters.recommendationType || r.recommendationType === filters.recommendationType
          const confMatch = filters.minConfidence === undefined || Number(r.confidenceScore) >= filters.minConfidence
          return typeMatch && confMatch
        })
      })
    }

    // Ranking Engine: Calculate discovery score for each hotel
    const scoredCandidates = candidates.map((h: any) => {
      let score = 100 // base score

      // Star rating contribution
      score += (h.starRating ?? 3) * 10

      // Active recommendations boost
      for (const rec of h.recommendations) {
        const conf = Number(rec.confidenceScore)
        score += conf * 50 // add up to 50 points per active recommendation
        
        // Extra boost for high priority recommendation types
        if (rec.recommendationType === 'PRICING_ADJUSTMENT' || rec.recommendationType === 'ROOM_UPGRADE') {
          score += 15
        }
      }

      // Occupancy optimization boost (if average occupancy rate is lower, boost visibility to fill rooms)
      const avgOccupancy = h.revenueMetrics.length > 0
        ? h.revenueMetrics.reduce((sum: number, m: any) => sum + Number(m.occupancyRate), 0) / h.revenueMetrics.length
        : 0.60
      if (avgOccupancy < 0.50) {
        score += 25 // Boost low-occupancy hotels
      }

      return {
        ...h,
        discoveryScore: score,
        avgOccupancy,
      }
    })

    // Sort by discoveryScore desc
    scoredCandidates.sort((a: any, b: any) => b.discoveryScore - a.discoveryScore)

    // Paginate
    const start = (pagination.page - 1) * pagination.limit
    const paginated = scoredCandidates.slice(start, start + pagination.limit)

    // Cache results
    try {
      await this.redis.set(cacheKey, JSON.stringify(paginated), 'EX', 300)
    } catch (err) {
      this.logger.warn({ err }, 'Redis discovery cache save failed')
    }

    return paginated
  }

  async discoverRooms(filters: { hotelId: string; roomTypeSlug?: string; maxPrice?: number }, pagination: PaginationParams): Promise<any[]> {
    const hotel = await (this.db as any).hotel.findUnique({ where: { id: filters.hotelId } })
    if (!hotel) return []

    // Fetch rooms and room types
    const whereRoomType: any = { hotelId: filters.hotelId, deletedAt: null }
    if (filters.roomTypeSlug) {
      whereRoomType.slug = filters.roomTypeSlug
    }
    if (filters.maxPrice !== undefined) {
      whereRoomType.basePrice = { lte: filters.maxPrice }
    }

    const roomTypes = await (this.db as any).roomType.findMany({
      where: whereRoomType,
      include: {
        rooms: {
          where: {
            operationalStatus: 'AVAILABLE',
            deletedAt: null,
          }
        }
      }
    })

    const result = roomTypes.map((rt: any) => {
      // Find room recommendations
      const hasUpgradePromo = rt.rooms.some((r: any) => r.occupancyStatus === 'VACANT')
      return {
        roomTypeId: rt.id,
        name: rt.name,
        slug: rt.slug,
        basePrice: Number(rt.basePrice),
        availableRoomsCount: rt.rooms.length,
        bedType: rt.bedType,
        amenities: rt.amenities,
        upsellPotential: hasUpgradePromo,
      }
    })

    // Paginate
    const start = (pagination.page - 1) * pagination.limit
    return result.slice(start, start + pagination.limit)
  }

  // Radial distance check (Haversine formula)
  private calculateHaversineDistance(lat1: number, lon1: number, lat2: number, lon2: number): number {
    const R = 6371 // Earth's radius in km
    const dLat = this.deg2rad(lat2 - lat1)
    const dLon = this.deg2rad(lon2 - lon1)
    const a =
      Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos(this.deg2rad(lat1)) *
        Math.cos(this.deg2rad(lat2)) *
        Math.sin(dLon / 2) *
        Math.sin(dLon / 2)
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))
    return R * c
  }

  private deg2rad(deg: number): number {
    return deg * (Math.PI / 180)
  }
}
