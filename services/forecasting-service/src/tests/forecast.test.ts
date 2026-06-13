import { ForecastEngine } from '../algorithms/ForecastEngine'

describe('ForecastEngine', () => {
  const engine = new ForecastEngine()

  it('should generate demand forecasts for given target dates', () => {
    const historicalMetrics = [
      { date: '2026-06-01', occupancyRate: 0.6, adr: 100, revpar: 60, bookingCount: 5 },
      { date: '2026-06-02', occupancyRate: 0.7, adr: 110, revpar: 77, bookingCount: 7 },
      { date: '2026-06-03', occupancyRate: 0.8, adr: 120, revpar: 96, bookingCount: 9 },
    ]

    const forecasts = engine.generate({
      hotelId: 'hotel-123',
      organizationId: 'org-123',
      targetDates: ['2026-06-15', '2026-06-16'],
      historicalMetrics,
      totalRooms: 10,
    })

    expect(forecasts).toHaveLength(2)
    expect(forecasts[0]?.hotelId).toBe('hotel-123')
    expect(forecasts[0]?.organizationId).toBe('org-123')
    expect(forecasts[0]?.projectedOccupancy).toBeGreaterThan(0)
    expect(forecasts[0]?.projectedAdr).toBeGreaterThan(0)
    expect(forecasts[0]?.projectedRevPar).toBeGreaterThan(0)
  })

  it('should calculate cancellation probability based on lead time and source', () => {
    // Direct booking with short lead time
    const result1 = engine.predictCancellationProbability({
      hotelId: 'hotel-123',
      organizationId: 'org-123',
      leadTime: 2,
      source: 'DIRECT',
      roomRate: 100,
      averageHistoricalCancellationRate: 0.15,
    })
    expect(result1.probability).toBeLessThan(0.15)

    // OTA booking with long lead time
    const result2 = engine.predictCancellationProbability({
      hotelId: 'hotel-123',
      organizationId: 'org-123',
      leadTime: 45,
      source: 'OTA',
      roomRate: 300,
      averageHistoricalCancellationRate: 0.15,
    })
    expect(result2.probability).toBeGreaterThan(0.15)
  })
})
