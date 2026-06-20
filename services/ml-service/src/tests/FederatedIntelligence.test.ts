import {
  FederatedIntelligence,
  PredictiveIntelligence,
  RecommendationSystem,
  AIModelRegistry
} from '../algorithms/FederatedIntelligence'

describe('Federated Intelligence Network System Tests (v9.0.0)', () => {
  let fedIntel: FederatedIntelligence
  let predIntel: PredictiveIntelligence
  let recSystem: RecommendationSystem
  let modelRegistry: AIModelRegistry

  beforeEach(() => {
    fedIntel = new FederatedIntelligence()
    predIntel = new PredictiveIntelligence()
    recSystem = new RecommendationSystem()
    modelRegistry = new AIModelRegistry()
  })

  test('should aggregate metrics with privacy preservation and compute regional benchmarks', () => {
    // Ingest cross-tenant metrics
    fedIntel.submitAnonymizedKPI({ tenantId: 'tenant_1', region: 'us-east-1', hotelType: 'resort', occupancyRate: 0.8, adrUsd: 200 })
    fedIntel.submitAnonymizedKPI({ tenantId: 'tenant_2', region: 'us-east-1', hotelType: 'resort', occupancyRate: 0.9, adrUsd: 220 })
    fedIntel.submitAnonymizedKPI({ tenantId: 'tenant_3', region: 'us-east-1', hotelType: 'resort', occupancyRate: 0.7, adrUsd: 180 })

    const benchmark = fedIntel.getGlobalBenchmarks('us-east-1', 'resort', 0.001)

    expect(benchmark.sampleSize).toBe(3)
    // Avg occupancy should be close to 0.8 (within noise range)
    expect(benchmark.avgOccupancyRate).toBeGreaterThan(0.7)
    expect(benchmark.avgOccupancyRate).toBeLessThan(0.9)
    // Avg ADR should be close to 200 (within noise range)
    expect(benchmark.avgAdrUsd).toBeGreaterThan(170)
    expect(benchmark.avgAdrUsd).toBeLessThan(230)
  })

  test('should forecast occupancy and output recommended staffing allocations', () => {
    const history = [0.65, 0.70, 0.72, 0.68, 0.75]
    const forecast = predIntel.forecastDemand(history)

    expect(forecast.expectedOccupancy).toBe(0.7)
    expect(forecast.confidenceInterval[0]).toBeLessThan(0.7)
    expect(forecast.confidenceInterval[1]).toBeGreaterThan(0.7)

    const staffing = predIntel.optimizeStaffing(forecast.expectedOccupancy, 120) // 120 guests

    expect(staffing.length).toBe(2)
    // Housekeeping FTEs = Math.round((0.7 * 120) / 15) = Math.round(84 / 15) = Math.round(5.6) = 6
    expect(staffing.find(s => s.department === 'housekeeping')?.recommendedFtes).toBe(6)
  })

  test('should generate pricing recommendation when local occupancy is high but adr lags benchmark', () => {
    const localKpis = { occupancyRate: 0.85, adrUsd: 150 }
    const benchmark = { region: 'us-east-1', hotelType: 'hotel', avgOccupancyRate: 0.75, avgAdrUsd: 200, avgRevparUsd: 150, sampleSize: 10 }

    const recommendations = recSystem.generateRecommendations(localKpis, benchmark)

    expect(recommendations.length).toBeGreaterThan(0)
    expect(recommendations.some(r => r.type === 'PRICING')).toBe(true)
    expect(recommendations.find(r => r.type === 'PRICING')?.actionPayload.targetRateIncrementFactor).toBe(1.12)
  })

  test('should generate marketing discount recommendation when local occupancy is low', () => {
    const localKpis = { occupancyRate: 0.55, adrUsd: 150 }
    const benchmark = { region: 'us-east-1', hotelType: 'hotel', avgOccupancyRate: 0.75, avgAdrUsd: 180, avgRevparUsd: 135, sampleSize: 10 }

    const recommendations = recSystem.generateRecommendations(localKpis, benchmark)

    expect(recommendations.some(r => r.type === 'MARKETING')).toBe(true)
    expect(recommendations.find(r => r.type === 'MARKETING')?.actionPayload.discountPercentage).toBe(15)
  })

  test('should register experiments and retrieve model with highest accuracy score', () => {
    modelRegistry.logExperiment('DemandForecaster', 'v1.0.0', { learningRate: 0.01 }, { loss: 0.05, accuracy: 0.88 })
    modelRegistry.logExperiment('DemandForecaster', 'v1.1.0', { learningRate: 0.005 }, { loss: 0.03, accuracy: 0.92 })
    modelRegistry.logExperiment('DemandForecaster', 'v1.2.0', { learningRate: 0.001 }, { loss: 0.04, accuracy: 0.90 })

    const bestModel = modelRegistry.getBestModel('DemandForecaster')

    expect(bestModel).not.toBeNull()
    expect(bestModel?.version).toBe('v1.1.0')
    expect(bestModel?.metrics.accuracy).toBe(0.92)
  })
})
