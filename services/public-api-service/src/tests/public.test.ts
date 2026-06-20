import { createApp } from '../app'
import { createHmac } from 'crypto'
import request from 'supertest'

describe('Public Partner API Security & Scoping', () => {
  let app: any
  let mockDb: any
  let mockRedis: any
  let mockEventPublisher: any
  let mockLogger: any
  let config: any

  beforeEach(() => {
    config = {
      DATABASE_URL: 'postgresql://localhost:5432/db',
      REDIS_URL: 'redis://localhost:6379',
      PORT: 3020,
      KAFKA_ENABLED: false,
      KAFKA_CLIENT_ID: 'test',
      KAFKA_GROUP_ID: 'test',
      RATE_LIMIT_WINDOW_MS: 60000,
      RATE_LIMIT_MAX_REQUESTS: 100,
      REQUIRE_SIGNING: true,
    }

    mockDb = {
      apiKey: {
        findUnique: jest.fn(),
      },
      hotel: {
        findMany: jest.fn().mockResolvedValue([{ id: 'hotel-1', name: 'Partner Hotel' }]),
        findUnique: jest.fn().mockResolvedValue({ id: 'hotel-1', organizationId: 'org-123' }),
      },
      booking: {
        findMany: jest.fn().mockResolvedValue([]),
        create: jest.fn().mockImplementation((args) => Promise.resolve({ id: 'b-1', ...args.data })),
      },
      inventory: {
        findMany: jest.fn().mockResolvedValue([]),
      }
    }

    mockRedis = {
      get: jest.fn(),
      set: jest.fn().mockResolvedValue('OK'),
      incr: jest.fn().mockResolvedValue(1),
      expire: jest.fn().mockResolvedValue(1),
      keys: jest.fn().mockResolvedValue([]),
      del: jest.fn().mockResolvedValue(1),
      ping: jest.fn().mockResolvedValue('PONG'),
    }

    mockEventPublisher = {
      publish: jest.fn().mockResolvedValue(undefined),
    }

    const { createLogger } = require('@smartflexi/shared-logger')
    mockLogger = createLogger({
      serviceName: 'public-api-service-test',
      environment: 'production',
      level: 'silent',
    })

    process.env['REQUIRE_SIGNING'] = 'true'

    // Require database wrapper overrides
    require('@smartflexi/shared-database').getPrismaClient = () => mockDb

    app = createApp(config, mockRedis, mockEventPublisher, mockLogger)
  })

  it('should block requests lacking an API key header', async () => {
    const res = await request(app)
      .get('/api/v1/public/hotels')

    expect(res.status).toBe(401)
    expect(res.body.success).toBe(false)
  })

  it('should validate API key session and check signature requirements', async () => {
    const rawKey = 'sf_part_123.secret456'
    const cachedData = {
      id: 'key-1',
      organizationId: 'org-123',
      partnerId: 'partner-1',
      status: 'ACTIVE',
      partnerStatus: 'ACTIVE',
      rateLimitWindowMs: 60000,
      rateLimitMaxRequests: 5,
      monthlyQuota: 1000,
      secretKey: 'signing-secret'
    }

    mockRedis.get.mockResolvedValue(JSON.stringify(cachedData))
    mockRedis.incr.mockResolvedValue(1) // Request count 1 (within limits)

    const timestamp = Date.now().toString()
    const signaturePayload = `${timestamp}.GET./api/v1/public/hotels.`
    const signature = createHmac('sha256', 'signing-secret').update(signaturePayload).digest('hex')

    const res = await request(app)
      .get('/api/v1/public/hotels')
      .set('X-API-Key', rawKey)
      .set('X-Timestamp', timestamp)
      .set('X-Signature', signature)
      .set('X-API-Version', 'v1.0.0')

    expect(res.status).toBe(200)
    expect(res.body.success).toBe(true)
    expect(res.body.data).toHaveLength(1)
    expect(mockDb.hotel.findMany).toHaveBeenCalledWith({
      where: { organizationId: 'org-123', deletedAt: null }
    })
  })

  it('should reject requests with expired timestamp signature payload (replay attack)', async () => {
    const rawKey = 'sf_part_123.secret456'
    const cachedData = {
      id: 'key-1',
      organizationId: 'org-123',
      partnerId: 'partner-1',
      status: 'ACTIVE',
      partnerStatus: 'ACTIVE',
      rateLimitWindowMs: 60000,
      rateLimitMaxRequests: 5,
      monthlyQuota: 1000,
      secretKey: 'signing-secret'
    }

    mockRedis.get.mockResolvedValue(JSON.stringify(cachedData))

    // 10 minutes ago timestamp (expired)
    const timestamp = (Date.now() - 600000).toString()
    const signaturePayload = `${timestamp}.GET./api/v1/public/hotels.`
    const signature = createHmac('sha256', 'signing-secret').update(signaturePayload).digest('hex')

    const res = await request(app)
      .get('/api/v1/public/hotels')
      .set('X-API-Key', rawKey)
      .set('X-Timestamp', timestamp)
      .set('X-Signature', signature)
      .set('X-API-Version', 'v1.0.0')

    expect(res.status).toBe(401)
    expect(res.body.error.message).toContain('replay attack')
  })

  it('should enforce rate limits and return 429 when counter exceeds threshold', async () => {
    const rawKey = 'sf_part_123.secret456'
    const cachedData = {
      id: 'key-1',
      organizationId: 'org-123',
      partnerId: 'partner-1',
      status: 'ACTIVE',
      partnerStatus: 'ACTIVE',
      rateLimitWindowMs: 60000,
      rateLimitMaxRequests: 5,
      monthlyQuota: 1000,
      secretKey: 'signing-secret'
    }

    mockRedis.get.mockResolvedValue(JSON.stringify(cachedData))
    mockRedis.incr.mockResolvedValue(6) // Request count 6 (exceeds limit 5)

    const timestamp = Date.now().toString()
    const signaturePayload = `${timestamp}.GET./api/v1/public/hotels.`
    const signature = createHmac('sha256', 'signing-secret').update(signaturePayload).digest('hex')

    const res = await request(app)
      .get('/api/v1/public/hotels')
      .set('X-API-Key', rawKey)
      .set('X-Timestamp', timestamp)
      .set('X-Signature', signature)
      .set('X-API-Version', 'v1.0.0')

    expect(res.status).toBe(429)
    expect(res.body.success).toBe(false)
  })

  it('should block unsupported API versions and return 400', async () => {
    const rawKey = 'sf_part_123.secret456'
    const cachedData = {
      id: 'key-1',
      organizationId: 'org-123',
      partnerId: 'partner-1',
      status: 'ACTIVE',
      partnerStatus: 'ACTIVE',
      rateLimitWindowMs: 60000,
      rateLimitMaxRequests: 5,
      monthlyQuota: 1000,
      secretKey: 'signing-secret'
    }

    mockRedis.get.mockResolvedValue(JSON.stringify(cachedData))
    mockRedis.incr.mockResolvedValue(1)

    const timestamp = Date.now().toString()
    const signaturePayload = `${timestamp}.GET./api/v1/public/hotels.`
    const signature = createHmac('sha256', 'signing-secret').update(signaturePayload).digest('hex')

    const res = await request(app)
      .get('/api/v1/public/hotels')
      .set('X-API-Key', rawKey)
      .set('X-Timestamp', timestamp)
      .set('X-Signature', signature)
      .set('X-API-Version', 'v0.0.9') // Unsupported version!

    expect(res.status).toBe(400)
    expect(res.body.error.code).toBe('UNSUPPORTED_VERSION')
  })
})
