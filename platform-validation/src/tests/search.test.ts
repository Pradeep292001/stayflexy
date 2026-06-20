import { z } from 'zod'
import { ContractValidator } from '../contracts/ContractValidator'
import { createEnvelopeSchema } from '../contracts/schemas/EventEnvelopeSchema'

// ─── Search and Discovery Event Schemas ──────────────────────────────────────────
const SearchIndexUpdatedPayloadSchema = z.object({
  timestamp: z.string().datetime(),
  indexedType: z.enum(['HOTEL', 'ROOM', 'BOOKING', 'GUEST']),
  id: z.string(),
})

const SearchRebuiltPayloadSchema = z.object({
  timestamp: z.string().datetime(),
  status: z.enum(['SUCCESS', 'FAILED']),
})

const DiscoveryUpdatedPayloadSchema = z.object({
  timestamp: z.string().datetime(),
  sourceTopic: z.string(),
  eventType: z.string(),
  id: z.string().optional(),
})

// Helpers
function makeSearchIndexUpdatedEnvelope(overrides = {}): any {
  return {
    eventId: 'e1a2b3c4-d5e6-4789-a012-f34567890abc',
    eventType: 'search.index.updated',
    aggregateId: 'hotel-001',
    aggregateType: 'Hotel',
    organizationId: 'org-001',
    version: 1,
    timestamp: new Date().toISOString(),
    payload: {
      timestamp: new Date().toISOString(),
      indexedType: 'HOTEL',
      id: 'hotel-001',
    },
    ...overrides,
  }
}

function makeSearchRebuiltEnvelope(overrides = {}): any {
  return {
    eventId: 'f1a2b3c4-d5e6-4789-a012-f34567890abc',
    eventType: 'search.rebuilt',
    aggregateId: 'all',
    aggregateType: 'SearchIndex',
    organizationId: 'system',
    version: 1,
    timestamp: new Date().toISOString(),
    payload: {
      timestamp: new Date().toISOString(),
      status: 'SUCCESS',
    },
    ...overrides,
  }
}

function makeDiscoveryUpdatedEnvelope(overrides = {}): any {
  return {
    eventId: 'd1a2b3c4-d5e6-4789-a012-f34567890abc',
    eventType: 'discovery.updated',
    aggregateId: 'rec-001',
    aggregateType: 'Recommendation',
    organizationId: 'org-001',
    version: 1,
    timestamp: new Date().toISOString(),
    payload: {
      timestamp: new Date().toISOString(),
      sourceTopic: 'recommendation.events',
      eventType: 'recommendation.generated',
      id: 'rec-001',
    },
    ...overrides,
  }
}

describe('Search and Discovery Event Contracts', () => {
  const validator = new ContractValidator()

  it('validates search.index.updated event contract', () => {
    const envelope = makeSearchIndexUpdatedEnvelope()
    const schema = createEnvelopeSchema(SearchIndexUpdatedPayloadSchema)
    const result = validator.validateEnvelope(envelope, schema, 'SearchIndexUpdatedEvent')
    expect(result.passed).toBe(true)
    expect(result.errors).toHaveLength(0)
  })

  it('validates search.rebuilt event contract', () => {
    const envelope = makeSearchRebuiltEnvelope()
    const schema = createEnvelopeSchema(SearchRebuiltPayloadSchema)
    const result = validator.validateEnvelope(envelope, schema, 'SearchRebuiltEvent')
    expect(result.passed).toBe(true)
  })

  it('validates discovery.updated event contract', () => {
    const envelope = makeDiscoveryUpdatedEnvelope()
    const schema = createEnvelopeSchema(DiscoveryUpdatedPayloadSchema)
    const result = validator.validateEnvelope(envelope, schema, 'DiscoveryUpdatedEvent')
    expect(result.passed).toBe(true)
  })

  it('fails contract validation on invalid payload structure', () => {
    const badEnvelope = makeSearchIndexUpdatedEnvelope({
      payload: {
        timestamp: 'invalid-date',
        indexedType: 'UNKNOWN_TYPE',
      }
    })
    const schema = createEnvelopeSchema(SearchIndexUpdatedPayloadSchema)
    const result = validator.validateEnvelope(badEnvelope, schema, 'SearchIndexUpdatedEvent')
    expect(result.passed).toBe(false)
    expect(result.errors.length).toBeGreaterThan(0)
  })
})

describe('Search Index Replay Safety & Idempotency', () => {
  const validator = new ContractValidator()

  it('detects duplicate indexing events in the pipeline', () => {
    const firstEvent = makeSearchIndexUpdatedEnvelope({ eventId: 'event-1' })
    const duplicateEvent = makeSearchIndexUpdatedEnvelope({ eventId: 'event-1' })
    
    const result = validator.validateNoDuplicateEventIds([
      firstEvent,
      makeSearchIndexUpdatedEnvelope({ eventId: 'event-2' }),
      duplicateEvent,
    ])
    
    expect(result.passed).toBe(false)
    expect(result.errors[0]).toContain('event-1')
  })
})

describe('Autocomplete Trie and Prefix Generation Validation', () => {
  function generatePrefixes(name: string): string[] {
    const words = name.toLowerCase().split(/\s+/)
    const prefixes: string[] = []
    for (const word of words) {
      const clean = word.replace(/[^a-z0-9]/g, '')
      for (let i = 1; i <= clean.length; i++) {
        prefixes.push(clean.substring(0, i))
      }
    }
    return prefixes
  }

  it('generates correct prefix keys for autocomplete trie lookup', () => {
    const hotelName = 'Grand Smartflexi'
    const prefixes = generatePrefixes(hotelName)
    
    // Check key prefixes generated for 'grand' and 'smartflexi'
    expect(prefixes).toContain('g')
    expect(prefixes).toContain('gr')
    expect(prefixes).toContain('gra')
    expect(prefixes).toContain('gran')
    expect(prefixes).toContain('grand')
    expect(prefixes).toContain('s')
    expect(prefixes).toContain('st')
    expect(prefixes).toContain('stay')
    expect(prefixes).toContain('smartflexi')
    expect(prefixes).not.toContain('grandsmartflexi')
  })
})

describe('Multi-Factor Discovery Scorer Properties', () => {
  interface HotelCandidate {
    id: string
    starRating: number
    occupancyRate: number
    recommendationsCount: number
    avgConfidence: number
  }

  function calculateScore(hotel: HotelCandidate): number {
    let score = 100
    score += hotel.starRating * 10
    score += hotel.recommendationsCount * (hotel.avgConfidence * 50)
    if (hotel.occupancyRate < 0.50) {
      score += 25
    }
    return score
  }

  it('awards higher score to hotels with low occupancy and active recommendations', () => {
    const hotelA: HotelCandidate = {
      id: 'A',
      starRating: 3,
      occupancyRate: 0.85,
      recommendationsCount: 0,
      avgConfidence: 0,
    }
    const hotelB: HotelCandidate = {
      id: 'B',
      starRating: 3,
      occupancyRate: 0.30, // low occupancy boost
      recommendationsCount: 2, // active recommendation boost
      avgConfidence: 0.9,
    }

    const scoreA = calculateScore(hotelA)
    const scoreB = calculateScore(hotelB)

    expect(scoreB).toBeGreaterThan(scoreA)
    expect(scoreB - scoreA).toBe(25 + (2 * 0.9 * 50)) // 115 points difference
  })
})

describe('Geo Search radial queries coordinates range validation', () => {
  function validateCoords(lat: number, lng: number): boolean {
    return lat >= -90 && lat <= 90 && lng >= -180 && lng <= 180
  }

  it('correctly accepts valid and rejects invalid coordinates ranges', () => {
    expect(validateCoords(40.7128, -74.006)).toBe(true)
    expect(validateCoords(-95, 100)).toBe(false)
    expect(validateCoords(45, 190)).toBe(false)
  })
})
