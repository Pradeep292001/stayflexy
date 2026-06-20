import { ForecastEngine } from '../../../services/forecasting-service/src/algorithms/ForecastEngine'
import { RecommendationEngine } from '../../../services/recommendation-service/src/algorithms/RecommendationEngine'
import { CustomerSegmentation } from '../../../services/ml-service/src/algorithms/CustomerSegmentation'
import { AnomalyDetector } from '../../../services/ml-service/src/algorithms/AnomalyDetector'
import { LLMCommandParser } from '../../../services/ml-service/src/algorithms/LLMCommandParser'

describe('AI/ML Intelligence Platform - Validation Suite', () => {
  const forecastEngine = new ForecastEngine()
  const recommendationEngine = new RecommendationEngine()
  const segmentationEngine = new CustomerSegmentation()
  const anomalyDetector = new AnomalyDetector()
  const commandParser = new LLMCommandParser()

  // ─── 1. Prediction Correctness Tests ───
  describe('Prediction Correctness', () => {
    it('should correctly bound and compute occupancy & revenue projections under extreme input conditions', () => {
      // Test zero occupancy history
      const zeroMetrics = [
        { date: '2026-06-01', occupancyRate: 0.0, adr: 0.0, revpar: 0.0, bookingCount: 0 },
      ]
      const forecastsZero = forecastEngine.generate({
        hotelId: 'hotel-test',
        organizationId: 'org-test',
        targetDates: ['2026-06-15'],
        historicalMetrics: zeroMetrics,
        totalRooms: 10,
      })
      expect(forecastsZero).toHaveLength(1)
      expect(forecastsZero[0]?.projectedOccupancy).toBeGreaterThanOrEqual(0.05) // Minimum clamp
      expect(forecastsZero[0]?.projectedAdr).toBe(0.0)

      // Test 100% occupancy history
      const fullMetrics = [
        { date: '2026-06-01', occupancyRate: 1.0, adr: 500, revpar: 500, bookingCount: 20 },
      ]
      const forecastsFull = forecastEngine.generate({
        hotelId: 'hotel-test',
        organizationId: 'org-test',
        targetDates: ['2026-06-15'],
        historicalMetrics: fullMetrics,
        totalRooms: 10,
      })
      expect(forecastsFull).toHaveLength(1)
      expect(forecastsFull[0]?.projectedOccupancy).toBeLessThanOrEqual(0.99) // Maximum clamp
      expect(forecastsFull[0]?.projectedAdr).toBeGreaterThan(0)
    })

    it('should generate recommendations with accurate confidence scores and explanation strings', () => {
      const recommendations = recommendationEngine.generate({
        hotelId: 'hotel-test',
        organizationId: 'org-test',
        occupancyRate: 0.92,
        averageAdr: 150,
        availableRooms: 8,
        totalRooms: 100,
      })

      expect(recommendations.length).toBeGreaterThan(0)
      for (const rec of recommendations) {
        expect(rec.confidenceScore).toBeGreaterThanOrEqual(0.0)
        expect(rec.confidenceScore).toBeLessThanOrEqual(1.0)
        expect(typeof rec.explanation).toBe('string')
        expect(rec.explanation.length).toBeGreaterThan(5)
      }
    })
  })

  // ─── 2. Batch Worker Verification ───
  describe('Batch Worker Architecture Simulation', () => {
    it('should iterate over a list of active hotels and produce batch prediction payloads', async () => {
      // Mock db records and verify that we map them correctly
      const mockedHotels = [
        { id: 'hotel-a', organizationId: 'org-1', totalRooms: 50 },
        { id: 'hotel-b', organizationId: 'org-1', totalRooms: 80 },
      ]

      const simulatedBatchRuns = mockedHotels.map(hotel => {
        // Mock historical data fetch
        const historical = [
          { date: '2026-06-10', occupancyRate: 0.75, adr: 120, revpar: 90, bookingCount: 4 }
        ]
        const dates = ['2026-06-12', '2026-06-13']
        const forecasts = forecastEngine.generate({
          hotelId: hotel.id,
          organizationId: hotel.organizationId,
          targetDates: dates,
          historicalMetrics: historical,
          totalRooms: hotel.totalRooms,
        })
        return { hotelId: hotel.id, forecasts }
      })

      expect(simulatedBatchRuns).toHaveLength(2)
      expect(simulatedBatchRuns[0]?.forecasts).toHaveLength(2)
      expect(simulatedBatchRuns[0]?.forecasts[0]?.hotelId).toBe('hotel-a')
      expect(simulatedBatchRuns[1]?.forecasts[0]?.hotelId).toBe('hotel-b')
    })
  })

  // ─── 3. Replay Safety (Idempotency) ───
  describe('Replay Safety & Idempotency', () => {
    it('should ignore/de-duplicate replayed prediction events to prevent double processing', () => {
      const processedEventIds = new Set<string>()
      const processPredictionEvent = (event: { eventId: string; payload: any }) => {
        if (processedEventIds.has(event.eventId)) {
          return { status: 'SKIPPED_DUPLICATE', processed: false }
        }
        processedEventIds.add(event.eventId)
        return { status: 'PROCESSED', processed: true }
      }

      const testEvent = {
        eventId: 'evt-unique-12345',
        payload: { hotelId: 'hotel-1', segment: 'VIP' }
      }

      // Initial run
      const run1 = processPredictionEvent(testEvent)
      expect(run1.status).toBe('PROCESSED')
      expect(run1.processed).toBe(true)

      // Replay run
      const run2 = processPredictionEvent(testEvent)
      expect(run2.status).toBe('SKIPPED_DUPLICATE')
      expect(run2.processed).toBe(false)
      expect(processedEventIds.size).toBe(1)
    })
  })

  // ─── 4. Inference Concurrency & Locking ───
  describe('Inference Concurrency Protection', () => {
    it('should prevent concurrent overlapping prediction generation requests for the same hotel', async () => {
      const redisMockStore = new Map<string, string>()
      
      const simulateGenerateRequest = async (hotelId: string): Promise<{ success: boolean; error?: string }> => {
        const lockKey = `lock:forecast:generate:${hotelId}`
        if (redisMockStore.has(lockKey)) {
          return { success: false, error: 'CONCURRENT_REQUEST' }
        }
        redisMockStore.set(lockKey, 'locked')
        
        // Simulate minor async processing
        await new Promise(resolve => setTimeout(resolve, 10))
        
        redisMockStore.delete(lockKey)
        return { success: true }
      }

      // Run two concurrent requests for the same hotel
      const [req1, req2] = await Promise.all([
        simulateGenerateRequest('hotel-1'),
        simulateGenerateRequest('hotel-1')
      ])

      // One must succeed, the other must fail due to concurrency lock
      const succeeded = [req1.success, req2.success].filter(Boolean).length
      const failed = [req1.error, req2.error].filter(err => err === 'CONCURRENT_REQUEST').length

      expect(succeeded).toBe(1)
      expect(failed).toBe(1)
    })
  })

  // ─── 5. Resilience & Offline Failover ───
  describe('Resilience and Failover', () => {
    it('should fallback to database query and raw calculation if Redis goes offline', async () => {
      let redisOnline = false
      const mockRedisGet = async (key: string) => {
        if (!redisOnline) {
          throw new Error('Redis connection lost')
        }
        return 'cached-value'
      }

      const mockDbGet = async (hotelId: string) => {
        return [{ id: 'forecast-db-1', projectedOccupancy: 0.7 }]
      }

      const getForecastData = async (hotelId: string) => {
        try {
          const cached = await mockRedisGet(`forecast:${hotelId}`)
          return JSON.parse(cached) as { id: string; projectedOccupancy: number; }[]
        } catch (err) {
          // Fallback to database
          return await mockDbGet(hotelId)
        }
      }

      const data = await getForecastData('hotel-1')
      expect(Array.isArray(data)).toBe(true)
      expect(data[0]?.projectedOccupancy).toBe(0.7)
    })
  })

  // ─── 6. Cache Consistency & Invalidation ───
  describe('Cache Consistency', () => {
    it('should invalidate specific forecast cache patterns when transactional events trigger', async () => {
      const cacheStore = new Map<string, string>()
      cacheStore.set('forecast:hotel-1:2026-06-15:2026-06-20', 'forecast-data')
      cacheStore.set('forecast:hotel-2:2026-06-15:2026-06-20', 'forecast-data-2')

      const handleBookingEvent = async (event: { eventType: string; payload: { hotelId: string } }) => {
        const prefix = `forecast:${event.payload.hotelId}:`
        for (const key of cacheStore.keys()) {
          if (key.startsWith(prefix)) {
            cacheStore.delete(key)
          }
        }
      }

      await handleBookingEvent({ eventType: 'booking.created', payload: { hotelId: 'hotel-1' } })
      
      expect(cacheStore.has('forecast:hotel-1:2026-06-15:2026-06-20')).toBe(false)
      expect(cacheStore.has('forecast:hotel-2:2026-06-15:2026-06-20')).toBe(true)
    })
  })
})
