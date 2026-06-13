import { createApiManagementRouter } from '../routes'
import express from 'express'
import request from 'supertest'

describe('API Key Management Operations', () => {
  let app: express.Application
  let mockDb: any
  let mockRedis: any
  let mockEventPublisher: any
  let mockLogger: any

  beforeEach(() => {
    mockDb = {
      partner: {
        findUnique: jest.fn().mockResolvedValue({ id: 'partner-1', organizationId: 'org-123', status: 'ACTIVE' }),
      },
      apiKey: {
        create: jest.fn().mockImplementation((args) => Promise.resolve({ id: 'key-1', ...args.data })),
        findUnique: jest.fn(),
        update: jest.fn(),
      }
    }

    mockRedis = {
      keys: jest.fn().mockResolvedValue([]),
      get: jest.fn().mockResolvedValue(null),
      set: jest.fn().mockResolvedValue('OK'),
      del: jest.fn().mockResolvedValue(1),
    }

    mockEventPublisher = {
      publish: jest.fn().mockResolvedValue(undefined),
    }

    mockLogger = {
      info: jest.fn(),
      warn: jest.fn(),
      error: jest.fn(),
    }

    app = express()
    app.use(express.json())
    // Mock user context injection
    app.use((req: any, res, next) => {
      req.user = { organizationId: 'org-123', userId: 'user-1', primaryRole: 'ADMIN' }
      next()
    })

    app.use('/api-management', createApiManagementRouter(mockDb, mockRedis, mockEventPublisher, mockLogger))
    app.use((err: any, req: any, res: any, next: any) => {
      res.status(err.statusCode || 500).json({ success: false, error: { code: err.code, message: err.message, statusCode: err.statusCode } })
    })
  })

  it('should generate a secure API key with prefix and publish api.key.created', async () => {
    const res = await request(app)
      .post('/api-management/api-keys')
      .send({ partnerId: 'partner-1', monthlyQuota: 5000 })

    expect(res.status).toBe(200)
    expect(res.body.success).toBe(true)
    expect(res.body.data.apiKey).toContain('sf_part_')
    expect(mockDb.apiKey.create).toHaveBeenCalled()
    expect(mockEventPublisher.publish).toHaveBeenCalledWith(
      'partner.events',
      expect.objectContaining({ eventType: 'api.key.created' })
    )
  })

  it('should validate API key, increment usage, and check active quota limit', async () => {
    const rawKey = 'sf_part_123.abc456'
    mockDb.apiKey.findUnique.mockResolvedValue({
      id: 'key-1',
      organizationId: 'org-123',
      partnerId: 'partner-1',
      status: 'ACTIVE',
      monthlyQuota: 1000,
      quotaUsed: 10,
      partner: { status: 'ACTIVE' }
    })
    mockDb.apiKey.update.mockResolvedValue({ id: 'key-1', quotaUsed: 11 })

    const res = await request(app)
      .post('/api-management/api-keys/validate')
      .send({ apiKey: rawKey })

    expect(res.status).toBe(200)
    expect(res.body.success).toBe(true)
    expect(res.body.data.valid).toBe(true)
    expect(mockDb.apiKey.update).toHaveBeenCalled()
    expect(mockEventPublisher.publish).toHaveBeenCalledWith(
      'partner.events',
      expect.objectContaining({ eventType: 'api.usage.metered' })
    )
  })

  it('should block validation and emit api.quota.exceeded if quota is exceeded', async () => {
    const rawKey = 'sf_part_123.abc456'
    mockDb.apiKey.findUnique.mockResolvedValue({
      id: 'key-1',
      organizationId: 'org-123',
      partnerId: 'partner-1',
      status: 'ACTIVE',
      monthlyQuota: 100,
      quotaUsed: 100, // Quota exceeded!
      partner: { status: 'ACTIVE' }
    })

    const res = await request(app)
      .post('/api-management/api-keys/validate')
      .send({ apiKey: rawKey })

    expect(res.status).toBe(403)
    expect(res.body.success).toBe(false)
    expect(mockDb.apiKey.update).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({ status: 'EXPIRED' })
      })
    )
    expect(mockEventPublisher.publish).toHaveBeenCalledWith(
      'partner.events',
      expect.objectContaining({ eventType: 'api.quota.exceeded' })
    )
  })

  it('should revoke a key and clear the associated Redis cache', async () => {
    mockDb.apiKey.findUnique.mockResolvedValue({ id: 'key-1', organizationId: 'org-123' })
    mockDb.apiKey.update.mockResolvedValue({ id: 'key-1', status: 'REVOKED' })
    mockRedis.keys.mockResolvedValue(['api-key:cache:sf_part_123.abc456'])
    mockRedis.get.mockResolvedValue(JSON.stringify({ id: 'key-1' }))

    const res = await request(app)
      .post('/api-management/api-keys/key-1/revoke')

    expect(res.status).toBe(200)
    expect(res.body.success).toBe(true)
    expect(mockRedis.del).toHaveBeenCalledWith('api-key:cache:sf_part_123.abc456')
  })
})
