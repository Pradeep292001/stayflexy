import type { PrismaClient } from '@smartflexi/shared-database'
import type Redis from 'ioredis'
import type { Logger } from '@smartflexi/shared-logger'

export interface SearchFilters {
  organizationId: string
  hotelId?: string
  city?: string
  minPrice?: number
  maxPrice?: number
  amenities?: string[]
  status?: string
  query?: string
}

export interface SearchSort {
  field: 'price' | 'rating' | 'createdAt'
  order: 'asc' | 'desc'
}

export interface PaginationParams {
  page: number
  limit: number
}

export class SearchIndex {
  constructor(
    private readonly db: PrismaClient,
    private readonly redis: Redis,
    private readonly logger: Logger
  ) {}

  async indexHotel(hotel: any): Promise<void> {
    try {
      const key = `search:hotel:${hotel.id}`
      const payload = {
        id: hotel.id,
        organizationId: hotel.organizationId,
        name: hotel.name,
        city: hotel.city,
        country: hotel.country,
        address: hotel.address,
        totalRooms: hotel.totalRooms,
        createdAt: hotel.createdAt?.toISOString(),
      }
      await this.redis.set(key, JSON.stringify(payload))

      // Autocomplete setup
      const prefixes = this.generatePrefixes(hotel.name.toLowerCase())
      for (const prefix of prefixes) {
        await this.redis.sadd(`autocomplete:hotel:${prefix}`, hotel.id)
      }
      await this.redis.sadd(`autocomplete:cities:${this.cleanPrefix(hotel.city)}`, hotel.city)
    } catch (err) {
      this.logger.error({ err, hotelId: hotel.id }, 'Failed to index hotel in Redis')
    }
  }

  async indexRoom(room: any): Promise<void> {
    try {
      const key = `search:room:${room.id}`
      const payload = {
        id: room.id,
        hotelId: room.hotelId,
        roomTypeId: room.roomTypeId,
        roomNumber: room.roomNumber,
        status: room.status,
        floor: room.floor,
        createdAt: room.createdAt?.toISOString(),
      }
      await this.redis.set(key, JSON.stringify(payload))
    } catch (err) {
      this.logger.error({ err, roomId: room.id }, 'Failed to index room in Redis')
    }
  }

  async indexBooking(booking: any): Promise<void> {
    try {
      const key = `search:booking:${booking.id}`
      const payload = {
        id: booking.id,
        organizationId: booking.organizationId,
        hotelId: booking.hotelId,
        bookingNumber: booking.bookingNumber,
        status: booking.status,
        source: booking.source,
        totalAmount: Number(booking.totalAmount),
        createdAt: booking.createdAt?.toISOString(),
      }
      await this.redis.set(key, JSON.stringify(payload))

      // Index booking number prefix for autocomplete
      const prefixes = this.generatePrefixes(booking.bookingNumber.toLowerCase())
      for (const prefix of prefixes) {
        await this.redis.sadd(`autocomplete:booking:${prefix}`, booking.id)
      }
    } catch (err) {
      this.logger.error({ err, bookingId: booking.id }, 'Failed to index booking in Redis')
    }
  }

  async indexGuest(guest: any): Promise<void> {
    try {
      const key = `search:guest:${guest.id}`
      const payload = {
        id: guest.id,
        bookingId: guest.bookingId,
        firstName: guest.firstName,
        lastName: guest.lastName,
        email: guest.email,
        phone: guest.phone,
        createdAt: guest.createdAt?.toISOString(),
      }
      await this.redis.set(key, JSON.stringify(payload))

      const fullName = `${guest.firstName} ${guest.lastName}`.toLowerCase()
      const prefixes = this.generatePrefixes(fullName)
      for (const prefix of prefixes) {
        await this.redis.sadd(`autocomplete:guest:${prefix}`, guest.id)
      }
    } catch (err) {
      this.logger.error({ err, guestId: guest.id }, 'Failed to index guest in Redis')
    }
  }

  async searchHotels(filters: SearchFilters, sort: SearchSort, pagination: PaginationParams): Promise<any[]> {
    let hotelIds: string[] = []

    try {
      // 1. Try to fetch matching keys from Redis
      const pattern = `search:hotel:*`
      const keys = await this.redis.keys(pattern)
      
      const hotels = []
      if (keys.length > 0) {
        const rawDocs = await this.redis.mget(...keys)
        for (const raw of rawDocs) {
          if (raw) {
            const h = JSON.parse(raw)
            if (h.organizationId === filters.organizationId) {
              if (!filters.city || h.city.toLowerCase() === filters.city.toLowerCase()) {
                if (!filters.query || h.name.toLowerCase().includes(filters.query.toLowerCase())) {
                  hotels.push(h)
                }
              }
            }
          }
        }
      }

      if (hotels.length > 0) {
        // Sort and Paginate
        hotels.sort((a, b) => {
          const ord = sort.order === 'asc' ? 1 : -1
          if (sort.field === 'createdAt') {
            return (new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()) * ord
          }
          return 0
        })

        const start = (pagination.page - 1) * pagination.limit
        return hotels.slice(start, start + pagination.limit)
      }
    } catch (err) {
      this.logger.warn({ err }, 'Redis search failed, falling back to DB')
    }

    // DB Fallback
    const dbWhere: any = { organizationId: filters.organizationId }
    if (filters.city) {
      dbWhere.city = { equals: filters.city, mode: 'insensitive' }
    }
    if (filters.query) {
      dbWhere.name = { contains: filters.query, mode: 'insensitive' }
    }

    const orderObj: any = {}
    if (sort.field === 'createdAt') {
      orderObj.createdAt = sort.order
    } else {
      orderObj.id = 'asc'
    }

    const hotelsDb = await (this.db as any).hotel.findMany({
      where: dbWhere,
      orderBy: orderObj,
      skip: (pagination.page - 1) * pagination.limit,
      take: pagination.limit,
    })

    return hotelsDb
  }

  async searchBookings(filters: SearchFilters, sort: SearchSort, pagination: PaginationParams): Promise<any[]> {
    try {
      const pattern = `search:booking:*`
      const keys = await this.redis.keys(pattern)
      
      const bookings = []
      if (keys.length > 0) {
        const rawDocs = await this.redis.mget(...keys)
        for (const raw of rawDocs) {
          if (raw) {
            const b = JSON.parse(raw)
            if (b.organizationId === filters.organizationId) {
              if (!filters.hotelId || b.hotelId === filters.hotelId) {
                if (!filters.status || b.status === filters.status) {
                  if (!filters.query || b.bookingNumber.toLowerCase().includes(filters.query.toLowerCase())) {
                    bookings.push(b)
                  }
                }
              }
            }
          }
        }
      }

      if (bookings.length > 0) {
        bookings.sort((a, b) => {
          const ord = sort.order === 'asc' ? 1 : -1
          if (sort.field === 'createdAt') {
            return (new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()) * ord
          }
          return 0
        })
        const start = (pagination.page - 1) * pagination.limit
        return bookings.slice(start, start + pagination.limit)
      }
    } catch (err) {
      this.logger.warn({ err }, 'Redis booking search failed, falling back to DB')
    }

    // DB Fallback
    const dbWhere: any = { organizationId: filters.organizationId }
    if (filters.hotelId) dbWhere.hotelId = filters.hotelId
    if (filters.status) dbWhere.status = filters.status
    if (filters.query) {
      dbWhere.bookingNumber = { contains: filters.query, mode: 'insensitive' }
    }

    const orderObj: any = {}
    if (sort.field === 'createdAt') {
      orderObj.createdAt = sort.order
    } else {
      orderObj.id = 'asc'
    }

    const bookingsDb = await (this.db as any).booking.findMany({
      where: dbWhere,
      orderBy: orderObj,
      skip: (pagination.page - 1) * pagination.limit,
      take: pagination.limit,
    })

    return bookingsDb
  }

  async autocomplete(prefix: string, type: 'hotel' | 'booking' | 'guest'): Promise<any[]> {
    const clean = this.cleanPrefix(prefix)
    try {
      const matchingIds = await this.redis.smembers(`autocomplete:${type}:${clean}`)
      if (matchingIds.length > 0) {
        const keys = matchingIds.map(id => `search:${type}:${id}`)
        const rawDocs = await this.redis.mget(...keys)
        return rawDocs.map(raw => raw ? JSON.parse(raw) : null).filter(Boolean)
      }
    } catch (err) {
      this.logger.warn({ err }, 'Autocomplete Redis lookup failed')
    }

    // DB fallback
    if (type === 'hotel') {
      return (this.db as any).hotel.findMany({
        where: { name: { contains: prefix, mode: 'insensitive' } },
        take: 10,
      })
    } else if (type === 'booking') {
      return (this.db as any).booking.findMany({
        where: { bookingNumber: { contains: prefix, mode: 'insensitive' } },
        take: 10,
      })
    } else if (type === 'guest') {
      return (this.db as any).bookingGuest.findMany({
        where: {
          OR: [
            { firstName: { contains: prefix, mode: 'insensitive' } },
            { lastName: { contains: prefix, mode: 'insensitive' } },
          ],
        },
        take: 10,
      })
    }
    return []
  }

  async rebuildIndex(): Promise<void> {
    this.logger.info('Starting full search index rebuild...')
    // 1. Flush search keys
    const keys = await this.redis.keys('search:*')
    const autokeys = await this.redis.keys('autocomplete:*')
    const all = [...keys, ...autokeys]
    if (all.length > 0) {
      await this.redis.del(...all)
    }

    // 2. Fetch and index hotels
    const hotels = await (this.db as any).hotel.findMany()
    for (const h of hotels) {
      await this.indexHotel(h)
    }

    // 3. Fetch and index rooms
    const rooms = await (this.db as any).room.findMany()
    for (const r of rooms) {
      await this.indexRoom(r)
    }

    // 4. Fetch and index bookings
    const bookings = await (this.db as any).booking.findMany()
    for (const b of bookings) {
      await this.indexBooking(b)
    }

    // 5. Fetch and index guests
    const guests = await (this.db as any).bookingGuest.findMany()
    for (const g of guests) {
      await this.indexGuest(g)
    }

    this.logger.info({
      hotels: hotels.length,
      rooms: rooms.length,
      bookings: bookings.length,
      guests: guests.length,
    }, 'Search index rebuild completed successfully')
  }

  private generatePrefixes(name: string): string[] {
    const words = name.split(/\s+/)
    const prefixes: string[] = []
    for (const word of words) {
      const clean = this.cleanPrefix(word)
      for (let i = 1; i <= clean.length; i++) {
        prefixes.push(clean.substring(0, i))
      }
    }
    return prefixes
  }

  private cleanPrefix(val: string): string {
    return val.toLowerCase().replace(/[^a-z0-9]/g, '')
  }
}
