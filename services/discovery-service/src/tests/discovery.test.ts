import { DiscoveryEngine } from '../discovery/DiscoveryEngine'

describe('DiscoveryEngine', () => {
  let discoveryEngine: DiscoveryEngine
  let mockRedis: any
  let mockDb: any
  let mockLogger: any

  beforeEach(() => {
    mockRedis = {
      get: jest.fn().mockResolvedValue(null),
      set: jest.fn().mockResolvedValue('OK'),
      del: jest.fn().mockResolvedValue(1),
    }

    mockDb = {
      hotel: {
        findMany: jest.fn().mockResolvedValue([]),
        findUnique: jest.fn().mockResolvedValue(null),
      },
      roomType: {
        findMany: jest.fn().mockResolvedValue([]),
      },
    }

    mockLogger = {
      info: jest.fn(),
      warn: jest.fn(),
      error: jest.fn(),
    }

    discoveryEngine = new DiscoveryEngine(mockDb, mockRedis, mockLogger)
  })

  it('should rank hotels based on active recommendations and occupancy rates', async () => {
    const mockHotels = [
      {
        id: 'hotel-1',
        name: 'Hotel Low Rank',
        organizationId: 'org-123',
        starRating: 3,
        latitude: 40.7128,
        longitude: -74.006,
        recommendations: [],
        revenueMetrics: [{ occupancyRate: 0.85 }],
      },
      {
        id: 'hotel-2',
        name: 'Hotel High Rank',
        organizationId: 'org-123',
        starRating: 5,
        latitude: 40.7306,
        longitude: -73.9352,
        recommendations: [
          {
            id: 'rec-1',
            recommendationType: 'PRICING_ADJUSTMENT',
            confidenceScore: 0.95,
          }
        ],
        revenueMetrics: [{ occupancyRate: 0.30 }], // Low occupancy boosts visibility
      }
    ]

    mockDb.hotel.findMany.mockResolvedValue(mockHotels)

    const results = await discoveryEngine.discoverHotels(
      { organizationId: 'org-123' },
      { page: 1, limit: 10 }
    )

    expect(results).toHaveLength(2)
    // Hotel 2 should be ranked higher due to star rating, active recommendations, and low occupancy
    expect(results[0].id).toBe('hotel-2')
    expect(results[0].discoveryScore).toBeGreaterThan(results[1].discoveryScore)
    expect(mockRedis.set).toHaveBeenCalled()
  })

  it('should filter hotels by radius using lat/lng coordinates', async () => {
    const mockHotels = [
      {
        id: 'hotel-nyc',
        name: 'NYC Center Hotel',
        organizationId: 'org-123',
        latitude: 40.7128, // NYC coords
        longitude: -74.006,
        recommendations: [],
        revenueMetrics: [],
      },
      {
        id: 'hotel-la',
        name: 'LA Beach Hotel',
        organizationId: 'org-123',
        latitude: 34.0522, // LA coords (thousands of miles away)
        longitude: -118.2437,
        recommendations: [],
        revenueMetrics: [],
      }
    ]

    mockDb.hotel.findMany.mockResolvedValue(mockHotels)

    // Discover near NYC (lat: 40.7, lng: -74.0) within 50km
    const results = await discoveryEngine.discoverHotels(
      {
        organizationId: 'org-123',
        lat: 40.7,
        lng: -74.0,
        radiusKm: 50,
      },
      { page: 1, limit: 10 }
    )

    expect(results).toHaveLength(1)
    expect(results[0].id).toBe('hotel-nyc')
  })

  it('should discover rooms and check for upsell potentials', async () => {
    mockDb.hotel.findUnique.mockResolvedValue({ id: 'hotel-123', organizationId: 'org-123' })
    mockDb.roomType.findMany.mockResolvedValue([
      {
        id: 'rt-1',
        name: 'Deluxe Suite',
        slug: 'deluxe-suite',
        basePrice: 200,
        bedType: 'KING',
        amenities: ['Wifi', 'Tub'],
        rooms: [{ id: 'r1', occupancyStatus: 'VACANT' }],
      }
    ])

    const rooms = await discoveryEngine.discoverRooms(
      { hotelId: 'hotel-123' },
      { page: 1, limit: 10 }
    )

    expect(rooms).toHaveLength(1)
    expect(rooms[0].roomTypeId).toBe('rt-1')
    expect(rooms[0].upsellPotential).toBe(true)
  })
})
