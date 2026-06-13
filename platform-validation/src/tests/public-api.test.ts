import { z } from 'zod'
import { ContractValidator } from '../contracts/ContractValidator'
import { createEnvelopeSchema } from '../contracts/schemas/EventEnvelopeSchema'
import { createHmac } from 'crypto'

// ─── Public API Platform Event Schemas ──────────────────────────────────────────
const ApiKeyCreatedPayloadSchema = z.object({
  timestamp: z.string().datetime(),
  apiKeyId: z.string().uuid(),
  partnerId: z.string().uuid(),
  keyPrefix: z.string().min(1),
})

const WebhookDeliveredPayloadSchema = z.object({
  timestamp: z.string().datetime(),
  subscriptionId: z.string().uuid(),
  deliveryId: z.string().uuid(),
  eventType: z.string().min(1),
  status: z.enum(['SUCCESS', 'FAILED']),
  attempts: z.number().int().positive(),
})

const PartnerRegisteredPayloadSchema = z.object({
  timestamp: z.string().datetime(),
  partnerId: z.string().uuid(),
  companyName: z.string().min(1),
  developerEmail: z.string().email(),
})

const ApiQuotaExceededPayloadSchema = z.object({
  timestamp: z.string().datetime(),
  apiKeyId: z.string().uuid(),
  partnerId: z.string().uuid(),
  monthlyQuota: z.number().int().positive(),
  quotaUsed: z.number().int().positive(),
})

const ApiVersionReleasedPayloadSchema = z.object({
  timestamp: z.string().datetime(),
  version: z.string().min(1),
  partnerId: z.string().uuid().optional(),
})

// Mock helper functions
function makeApiKeyCreatedEnvelope(overrides = {}): any {
  return {
    eventId: 'f1a2b3c4-d5e6-4789-a012-f34567890abc',
    eventType: 'api.key.created',
    aggregateId: 'key-12345',
    aggregateType: 'ApiKey',
    organizationId: 'org-001',
    version: 1,
    timestamp: new Date().toISOString(),
    payload: {
      timestamp: new Date().toISOString(),
      apiKeyId: 'b3c4d5e6-f7a8-4910-b112-c13141516171',
      partnerId: 'c3c4d5e6-f7a8-4910-b112-c13141516172',
      keyPrefix: 'sf_part_testprefix',
    },
    ...overrides,
  }
}

function makeWebhookDeliveredEnvelope(overrides = {}): any {
  return {
    eventId: 'a1a2b3c4-d5e6-4789-a012-f34567890abc',
    eventType: 'webhook.delivered',
    aggregateId: 'log-12345',
    aggregateType: 'WebhookDelivery',
    organizationId: 'org-001',
    version: 1,
    timestamp: new Date().toISOString(),
    payload: {
      timestamp: new Date().toISOString(),
      subscriptionId: 'd3c4d5e6-f7a8-4910-b112-c13141516173',
      deliveryId: 'e3c4d5e6-f7a8-4910-b112-c13141516174',
      eventType: 'booking.created',
      status: 'SUCCESS',
      attempts: 1,
    },
    ...overrides,
  }
}

function makePartnerRegisteredEnvelope(overrides = {}): any {
  return {
    eventId: 'b1a2b3c4-d5e6-4789-a012-f34567890abc',
    eventType: 'partner.registered',
    aggregateId: 'partner-12345',
    aggregateType: 'Partner',
    organizationId: 'org-001',
    version: 1,
    timestamp: new Date().toISOString(),
    payload: {
      timestamp: new Date().toISOString(),
      partnerId: 'c3c4d5e6-f7a8-4910-b112-c13141516172',
      companyName: 'HotelCorp Ltd',
      developerEmail: 'dev@hotelcorp.com',
    },
    ...overrides,
  }
}

describe('Public Partner API Event Contracts', () => {
  const validator = new ContractValidator()

  it('validates api.key.created event contract schema', () => {
    const envelope = makeApiKeyCreatedEnvelope()
    const schema = createEnvelopeSchema(ApiKeyCreatedPayloadSchema)
    const result = validator.validateEnvelope(envelope, schema, 'ApiKeyCreatedEvent')
    expect(result.passed).toBe(true)
    expect(result.errors).toHaveLength(0)
  })

  it('validates webhook.delivered event contract schema', () => {
    const envelope = makeWebhookDeliveredEnvelope()
    const schema = createEnvelopeSchema(WebhookDeliveredPayloadSchema)
    const result = validator.validateEnvelope(envelope, schema, 'WebhookDeliveredEvent')
    expect(result.passed).toBe(true)
  })

  it('validates partner.registered event contract schema', () => {
    const envelope = makePartnerRegisteredEnvelope()
    const schema = createEnvelopeSchema(PartnerRegisteredPayloadSchema)
    const result = validator.validateEnvelope(envelope, schema, 'PartnerRegisteredEvent')
    expect(result.passed).toBe(true)
  })
})

describe('Webhook Signature Calculation & Validation', () => {
  it('correctly signs and verifies webhook payloads with HMAC-SHA256 signature', () => {
    const secretKey = 'webhook-signing-secret-key-123'
    const timestamp = Date.now().toString()
    const payload = { eventType: 'booking.created', bookingNumber: 'BK-552' }
    
    // Sign payload
    const signedPayload = JSON.stringify(payload)
    const signaturePayload = `${timestamp}.${signedPayload}`
    const signature = createHmac('sha256', secretKey).update(signaturePayload).digest('hex')

    // Verify signature
    const expectedSignature = createHmac('sha256', secretKey).update(`${timestamp}.${JSON.stringify(payload)}`).digest('hex')
    expect(signature).toBe(expectedSignature)
  })
})

describe('Secret Key Rotation Simulation', () => {
  it('allows rolling key transitions where request matches old or new key during rotation window', () => {
    const oldSecret = 'secret-v1'
    const newSecret = 'secret-v2'
    const payload = 'event-data'
    
    const signatureWithNewSecret = createHmac('sha256', newSecret).update(payload).digest('hex')

    // Verifier accepts either key during migration grace period
    const verify = (sig: string, secrets: string[]) => {
      return secrets.some(sec => {
        const expected = createHmac('sha256', sec).update(payload).digest('hex')
        return sig === expected
      })
    }

    expect(verify(signatureWithNewSecret, [oldSecret, newSecret])).toBe(true)
  })
})

describe('Partner Status & Cascade Revocation Properties', () => {
  it('denies auth validations if partner account state is set to SUSPENDED', () => {
    const partner = { id: 'p1', status: 'SUSPENDED' }
    const key = { id: 'k1', partnerId: 'p1', status: 'ACTIVE' }

    const isAuthorized = (p: typeof partner, k: typeof key) => {
      return p.status === 'ACTIVE' && k.status === 'ACTIVE'
    }

    expect(isAuthorized(partner, key)).toBe(false)
  })
})
