import { createDeveloperRouter } from '../routes'
import { WebhookDeliveryWorker } from '../workers/WebhookDeliveryWorker'
import express from 'express'
import request from 'supertest'

describe('Developer Platform & Webhook Subscriptions', () => {
  let app: express.Application
  let mockDb: any
  let mockRedis: any
  let mockEventPublisher: any
  let mockLogger: any

  beforeEach(() => {
    mockDb = {
      partner: {
        create: jest.fn().mockImplementation((args) => Promise.resolve({ id: 'partner-1', ...args.data })),
        findUnique: jest.fn().mockResolvedValue({ id: 'partner-1', organizationId: 'org-123' }),
        update: jest.fn().mockResolvedValue({ id: 'partner-1', status: 'SUSPENDED' }),
      },
      apiKey: {
        updateMany: jest.fn().mockResolvedValue({ count: 2 }),
      },
      webhookSubscription: {
        create: jest.fn().mockImplementation((args) => Promise.resolve({ id: 'sub-1', ...args.data })),
        findMany: jest.fn().mockResolvedValue([]),
        findUnique: jest.fn(),
        update: jest.fn(),
      },
      webhookDeliveryLog: {
        create: jest.fn().mockImplementation((args) => Promise.resolve({ id: 'log-1', ...args.data })),
        update: jest.fn(),
        findMany: jest.fn().mockResolvedValue([]),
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
    app.use((req: any, res, next) => {
      req.user = { organizationId: 'org-123', userId: 'user-1', primaryRole: 'ADMIN' }
      next()
    })

    app.use('/developer', createDeveloperRouter(mockDb, mockRedis, mockEventPublisher, mockLogger))
  })

  it('should register a new partner profile and emit partner.registered', async () => {
    const res = await request(app)
      .post('/developer/partners/register')
      .send({ companyName: 'HotelCorp', developerEmail: 'dev@hotelcorp.com' })

    expect(res.status).toBe(200)
    expect(res.body.success).toBe(true)
    expect(mockDb.partner.create).toHaveBeenCalled()
    expect(mockEventPublisher.publish).toHaveBeenCalledWith(
      'partner.events',
      expect.objectContaining({ eventType: 'partner.registered' })
    )
  })

  it('should create a webhook subscription with a signed secret key', async () => {
    const res = await request(app)
      .post('/developer/webhooks/subscriptions')
      .send({
        partnerId: 'partner-1',
        targetUrl: 'https://webhook.hotelcorp.com/events',
        eventTypes: ['booking.created']
      })

    expect(res.status).toBe(200)
    expect(res.body.success).toBe(true)
    expect(res.body.data.secretKey).toContain('whsec_')
  })

  it('should suspend partner profiles and cascade suspend keys', async () => {
    const res = await request(app)
      .post('/developer/partners/partner-1/suspend')

    expect(res.status).toBe(200)
    expect(res.body.success).toBe(true)
    expect(mockDb.apiKey.updateMany).toHaveBeenCalledWith({
      where: { partnerId: 'partner-1' },
      data: { status: 'REVOKED' }
    })
  })
})
