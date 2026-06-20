import { SearchIndex } from '../indexing/SearchIndex'

describe('SearchIndex Engine', () => {
  let searchIndex: SearchIndex
  let mockRedis: any
  let mockDb: any
  let mockLogger: any

  beforeEach(() => {
    mockRedis = {
      get: jest.fn(),
      set: jest.fn(),
      keys: jest.fn().mockResolvedValue([]),
      mget: jest.fn().mockResolvedValue([]),
      sadd: jest.fn().mockResolvedValue(1),
      smembers: jest.fn().mockResolvedValue([]),
      del: jest.fn().mockResolvedValue(1),
    }

    mockDb = {
      hotel: {
        findMany: jest.fn().mockResolvedValue([]),
      },
      booking: {
        findMany: jest.fn().mockResolvedValue([]),
      },
      bookingGuest: {
        findMany: jest.fn().mockResolvedValue([]),
      },
      room: {
        findMany: jest.fn().mockResolvedValue([]),
      },
    }

    mockLogger = {
      info: jest.fn(),
      warn: jest.fn(),
      error: jest.fn(),
    }

    searchIndex = new SearchIndex(mockDb, mockRedis, mockLogger)
  })

  it('should correctly index a hotel in Redis and add autocomplete prefixes', async () => {
    const hotel = {
      id: 'hotel-123',
      organizationId: 'org-456',
      name: 'Smartflexi Grand',
      city: 'New York',
      country: 'US',
      address: '123 Broadway',
      totalRooms: 150,
      createdAt: new Date(),
    }

    await searchIndex.indexHotel(hotel)

    expect(mockRedis.set).toHaveBeenCalledWith(
      'search:hotel:hotel-123',
      expect.stringContaining('Smartflexi Grand')
    )
    // Autocomplete keys should be added
    expect(mockRedis.sadd).toHaveBeenCalledWith(
      expect.stringContaining('autocomplete:hotel:stay'),
      'hotel-123'
    )
    expect(mockRedis.sadd).toHaveBeenCalledWith(
      expect.stringContaining('autocomplete:cities:newyork'),
      'New York'
    )
  })

  it('should search hotels using Redis cache if data is present', async () => {
    const hotelRaw = JSON.stringify({
      id: 'hotel-123',
      organizationId: 'org-456',
      name: 'Smartflexi Grand',
      city: 'New York',
      createdAt: new Date().toISOString(),
    })

    mockRedis.keys.mockResolvedValue(['search:hotel:hotel-123'])
    mockRedis.mget.mockResolvedValue([hotelRaw])

    const results = await searchIndex.searchHotels(
      { organizationId: 'org-456', city: 'New York' },
      { field: 'createdAt', order: 'desc' },
      { page: 1, limit: 10 }
    )

    expect(results).toHaveLength(1)
    expect(results[0].id).toBe('hotel-123')
    expect(mockDb.hotel.findMany).not.toHaveBeenCalled()
  })

  it('should fallback to database when Redis search fails or has no keys', async () => {
    mockRedis.keys.mockRejectedValue(new Error('Redis connection error'))
    mockDb.hotel.findMany.mockResolvedValue([
      { id: 'hotel-789', name: 'DB Hotel', organizationId: 'org-456' }
    ])

    const results = await searchIndex.searchHotels(
      { organizationId: 'org-456', query: 'DB' },
      { field: 'createdAt', order: 'desc' },
      { page: 1, limit: 10 }
    )

    expect(results).toHaveLength(1)
    expect(results[0].id).toBe('hotel-789')
    expect(mockLogger.warn).toHaveBeenCalled()
    expect(mockDb.hotel.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({
          organizationId: 'org-456',
          name: expect.objectContaining({ contains: 'DB' }),
        })
      })
    )
  })

  it('should rebuild search index by querying all models from DB', async () => {
    mockRedis.keys.mockResolvedValue(['search:hotel:old'])
    mockDb.hotel.findMany.mockResolvedValue([{ id: 'h1', name: 'H1', city: 'City1' }])
    mockDb.room.findMany.mockResolvedValue([{ id: 'r1', hotelId: 'h1', roomNumber: '101' }])
    mockDb.booking.findMany.mockResolvedValue([{ id: 'b1', organizationId: 'org-1', bookingNumber: 'SF101', totalAmount: 120 }])
    mockDb.bookingGuest.findMany.mockResolvedValue([{ id: 'g1', firstName: 'John', lastName: 'Doe' }])

    await searchIndex.rebuildIndex()

    expect(mockRedis.del).toHaveBeenCalled()
    expect(mockRedis.set).toHaveBeenCalledWith('search:hotel:h1', expect.any(String))
    expect(mockRedis.set).toHaveBeenCalledWith('search:room:r1', expect.any(String))
    expect(mockRedis.set).toHaveBeenCalledWith('search:booking:b1', expect.any(String))
    expect(mockRedis.set).toHaveBeenCalledWith('search:guest:g1', expect.any(String))
    expect(mockLogger.info).toHaveBeenCalledWith(
      expect.objectContaining({ hotels: 1, rooms: 1, bookings: 1, guests: 1 }),
      expect.any(String)
    )
  })
})
