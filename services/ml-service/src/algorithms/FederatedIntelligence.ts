import { v4 as uuidv4 } from 'uuid'

// ============================================================================
// 1. Privacy-Preserving Federated Intelligence Engine
// ============================================================================

export interface AnonymizedKPI {
  region: string
  hotelType: 'resort' | 'hotel' | 'hostel' | 'apartment'
  occupancyRate: number
  adrUsd: number
  revparUsd: number
  timestamp: string
}

export interface GlobalBenchmark {
  region: string
  hotelType: string
  avgOccupancyRate: number
  avgAdrUsd: number
  avgRevparUsd: number
  sampleSize: number
}

export class FederatedIntelligence {
  private anonymizedStore: AnonymizedKPI[] = []

  // Ingests and anonymizes data from individual tenants (Privacy Guard)
  submitAnonymizedKPI(
    rawTenantKPI: {
      tenantId: string
      region: string
      hotelType: AnonymizedKPI['hotelType']
      occupancyRate: number
      adrUsd: number
    }
  ): void {
    // Zero out tenantId to preserve data privacy and prevent cross-tenant leakage
    this.anonymizedStore.push({
      region: rawTenantKPI.region,
      hotelType: rawTenantKPI.hotelType,
      occupancyRate: rawTenantKPI.occupancyRate,
      adrUsd: rawTenantKPI.adrUsd,
      revparUsd: rawTenantKPI.occupancyRate * rawTenantKPI.adrUsd,
      timestamp: new Date().toISOString()
    })
  }

  // Generates global benchmarks using differential-privacy-like aggregation noise
  getGlobalBenchmarks(region: string, hotelType: string, privacyNoiseScale = 0.01): GlobalBenchmark {
    const matches = this.anonymizedStore.filter(
      kpi => kpi.region === region && kpi.hotelType === hotelType
    )

    if (matches.length === 0) {
      return { region, hotelType, avgOccupancyRate: 0, avgAdrUsd: 0, avgRevparUsd: 0, sampleSize: 0 }
    }

    const totalOccupancy = matches.reduce((sum, m) => sum + m.occupancyRate, 0)
    const totalAdr = matches.reduce((sum, m) => sum + m.adrUsd, 0)
    const totalRevpar = matches.reduce((sum, m) => sum + m.revparUsd, 0)
    const count = matches.length

    // Add Laplacian-like noise for differential privacy
    const noiseOccupancy = (Math.random() - 0.5) * privacyNoiseScale
    const noiseAdr = (Math.random() - 0.5) * privacyNoiseScale * 10

    const rawAvgOccupancy = totalOccupancy / count
    const rawAvgAdr = totalAdr / count

    return {
      region,
      hotelType,
      avgOccupancyRate: parseFloat(Math.min(1.0, Math.max(0.0, rawAvgOccupancy + noiseOccupancy)).toFixed(3)),
      avgAdrUsd: parseFloat(Math.max(0.0, rawAvgAdr + noiseAdr).toFixed(2)),
      avgRevparUsd: parseFloat((totalRevpar / count).toFixed(2)),
      sampleSize: count
    }
  }
}

// ============================================================================
// 2. Predictive Intelligence & Staffing Optimization
// ============================================================================

export interface StaffingRecommendation {
  department: 'front_desk' | 'housekeeping' | 'maintenance'
  recommendedFtes: number
  justification: string
}

export class PredictiveIntelligence {
  forecastDemand(historicalOccupancy: number[]): { expectedOccupancy: number; confidenceInterval: [number, number] } {
    if (historicalOccupancy.length === 0) {
      return { expectedOccupancy: 0.5, confidenceInterval: [0.4, 0.6] }
    }
    const sum = historicalOccupancy.reduce((a, b) => a + b, 0)
    const avg = sum / historicalOccupancy.length
    // Simple forecast boundary
    return {
      expectedOccupancy: parseFloat(avg.toFixed(3)),
      confidenceInterval: [parseFloat(Math.max(0, avg - 0.08).toFixed(3)), parseFloat(Math.min(1, avg + 0.08).toFixed(3))]
    }
  }

  optimizeStaffing(expectedOccupancy: number, guestCount: number): StaffingRecommendation[] {
    const housekeepingFtes = Math.max(1, Math.round((expectedOccupancy * guestCount) / 15))
    const frontDeskFtes = Math.max(1, Math.round(guestCount / 40))

    return [
      {
        department: 'housekeeping',
        recommendedFtes: housekeepingFtes,
        justification: `Based on predicted occupancy of ${(expectedOccupancy * 100).toFixed(0)}% and ${guestCount} active guests.`
      },
      {
        department: 'front_desk',
        recommendedFtes: frontDeskFtes,
        justification: `Based on guest volume ratio of 1 FTE per 40 guests.`
      }
    ]
  }
}

// ============================================================================
// 3. Recommendation System Engine
// ============================================================================

export interface MarketRecommendation {
  type: 'PRICING' | 'MARKETING' | 'OPERATIONAL'
  score: number // Confidence score: 0.0 to 1.0
  recommendationText: string
  actionPayload: Record<string, any>
}

export class RecommendationSystem {
  generateRecommendations(
    localKpis: { occupancyRate: number; adrUsd: number },
    benchmark: GlobalBenchmark
  ): MarketRecommendation[] {
    const recs: MarketRecommendation[] = []

    // 1. Pricing recommendations
    if (localKpis.occupancyRate > benchmark.avgOccupancyRate && localKpis.adrUsd < benchmark.avgAdrUsd) {
      recs.push({
        type: 'PRICING',
        score: 0.85,
        recommendationText: `Your occupancy rate (${(localKpis.occupancyRate * 100).toFixed(1)}%) exceeds regional benchmark (${(benchmark.avgOccupancyRate * 100).toFixed(1)}%) but your ADR is lower. Recommended to increase rates by 12%.`,
        actionPayload: { targetRateIncrementFactor: 1.12 }
      })
    }

    // 2. Marketing recommendations
    if (localKpis.occupancyRate < benchmark.avgOccupancyRate - 0.1) {
      recs.push({
        type: 'MARKETING',
        score: 0.90,
        recommendationText: `Your occupancy lags regional benchmarks by more than 10%. Triggering regional promotional campaigns.`,
        actionPayload: { discountCode: 'REGIONAL_BOOST_15', discountPercentage: 15 }
      })
    }

    // Default Operational recommendations
    recs.push({
      type: 'OPERATIONAL',
      score: 0.75,
      recommendationText: `Optimize housekeeping schedules dynamically based on check-in arrival windows.`,
      actionPayload: { enableDynamicSchedules: true }
    })

    return recs
  }
}

// ============================================================================
// 4. AI Research & Model Experiment Registry
// ============================================================================

export interface ModelExperiment {
  experimentId: string
  modelName: string
  version: string
  parameters: Record<string, any>
  metrics: { loss: number; accuracy: number }
  status: 'ACTIVE' | 'ARCHIVED'
}

export class AIModelRegistry {
  private experiments: ModelExperiment[] = []

  logExperiment(
    modelName: string,
    version: string,
    parameters: Record<string, any>,
    metrics: { loss: number; accuracy: number }
  ): ModelExperiment {
    const exp: ModelExperiment = {
      experimentId: 'exp_' + uuidv4().substring(0, 8),
      modelName,
      version,
      parameters,
      metrics,
      status: 'ACTIVE'
    }
    this.experiments.push(exp)
    return exp
  }

  getBestModel(modelName: string): ModelExperiment | null {
    const models = this.experiments.filter(e => e.modelName === modelName)
    if (models.length === 0) return null
    return models.sort((a, b) => b.metrics.accuracy - a.metrics.accuracy)[0] ?? null
  }
}
