import type { HistoricalMetric } from './types'

export type ForecastConfidence = 'LOW' | 'MEDIUM' | 'HIGH'

export interface ForecastDataPointProps {
  organizationId: string
  hotelId: string
  forecastDate: string
  projectedOccupancy: number
  projectedAdr: number
  projectedRevPar: number
  confidence: ForecastConfidence
  bookingVelocity: number | null
  competitorRateIndex: number | null
  eventImpact: any
  forecastedBy: string
}

export interface ForecastInput {
  hotelId: string
  organizationId: string
  targetDates: string[]
  historicalMetrics: HistoricalMetric[]
  totalRooms: number
}

export interface CancellationPredictionInput {
  hotelId: string
  organizationId: string
  leadTime: number
  source: string // e.g. OTA, DIRECT
  roomRate: number
  averageHistoricalCancellationRate?: number
}

export class ForecastEngine {
  generate(input: ForecastInput): ForecastDataPointProps[] {
    const forecasts: ForecastDataPointProps[] = []

    const avgOccupancy = this.computeWeightedAvgOccupancy(input.historicalMetrics)
    const avgAdr = this.computeWeightedAvgAdr(input.historicalMetrics)
    const bookingVelocity = this.computeBookingVelocity(input.historicalMetrics)

    for (const targetDate of input.targetDates) {
      const dateObj = new Date(targetDate)
      const dayOfWeek = dateObj.getDay()
      // Weekend factors: peak occupancies on Friday/Saturday
      const isWeekend = dayOfWeek === 5 || dayOfWeek === 6
      const weekendFactor = isWeekend ? 1.15 : 0.95

      // Seasonality factor (simplified monthly multiplier)
      const month = dateObj.getMonth()
      let seasonFactor = 1.0
      if ([5, 6, 7, 11].includes(month)) seasonFactor = 1.10 // Summer / Holiday peak
      if ([0, 1, 8].includes(month)) seasonFactor = 0.90 // Winter low

      const similarDayMetrics = this.getSimilarDayOfWeekMetrics(input.historicalMetrics, dayOfWeek)
      const baseOccupancy = similarDayMetrics.length > 0
        ? this.computeWeightedAvgOccupancy(similarDayMetrics)
        : avgOccupancy

      // Weighted regression simulation
      const projectedOccupancy = Math.min(0.99, Math.max(0.05, baseOccupancy * weekendFactor * seasonFactor))
      const projectedAdr = Math.round(avgAdr * weekendFactor * seasonFactor * 100) / 100
      const projectedRevPar = Math.round(projectedAdr * projectedOccupancy * 100) / 100

      const confidence: ForecastConfidence = input.historicalMetrics.length >= 60
        ? 'HIGH'
        : input.historicalMetrics.length >= 30
          ? 'MEDIUM'
          : 'LOW'

      forecasts.push({
        organizationId: input.organizationId,
        hotelId: input.hotelId,
        forecastDate: targetDate,
        projectedOccupancy,
        projectedAdr,
        projectedRevPar,
        confidence,
        bookingVelocity,
        competitorRateIndex: 1.0,
        eventImpact: {},
        forecastedBy: 'ALGORITHM',
      })
    }

    return forecasts
  }

  predictCancellationProbability(input: CancellationPredictionInput): { probability: number; riskScore: number } {
    let probability = input.averageHistoricalCancellationRate ?? 0.15

    // Adjust based on lead time
    if (input.leadTime <= 1) {
      probability *= 0.3
    } else if (input.leadTime <= 3) {
      probability *= 0.6
    } else if (input.leadTime > 30) {
      probability *= 1.4
    } else if (input.leadTime > 90) {
      probability *= 1.8
    }

    // Adjust based on channel source
    if (input.source.toUpperCase() === 'OTA') {
      probability *= 1.3
    } else if (['DIRECT', 'WALK_IN'].includes(input.source.toUpperCase())) {
      probability *= 0.7
    }

    // Adjust based on rate pricing outlier
    if (input.roomRate > 250) {
      probability *= 1.2
    } else if (input.roomRate < 70) {
      probability *= 0.9
    }

    // Clamp
    probability = Math.min(0.99, Math.max(0.01, probability))
    probability = Math.round(probability * 1000) / 1000

    return {
      probability,
      riskScore: probability, // mapped directly
    }
  }

  private computeWeightedAvgOccupancy(metrics: HistoricalMetric[]): number {
    if (metrics.length === 0) return 0.60
    let weightedSum = 0
    let totalWeight = 0
    metrics.forEach((m, i) => {
      const weight = i + 1
      weightedSum += m.occupancyRate * weight
      totalWeight += weight
    })
    return totalWeight > 0 ? weightedSum / totalWeight : 0.60
  }

  private computeWeightedAvgAdr(metrics: HistoricalMetric[]): number {
    if (metrics.length === 0) return 100
    let weightedSum = 0
    let totalWeight = 0
    metrics.forEach((m, i) => {
      const weight = i + 1
      weightedSum += m.adr * weight
      totalWeight += weight
    })
    return totalWeight > 0 ? weightedSum / totalWeight : 100
  }

  private computeBookingVelocity(metrics: HistoricalMetric[]): number {
    if (metrics.length < 7) return 0
    const last7 = metrics.slice(-7)
    const totalBookings = last7.reduce((sum, m) => sum + m.bookingCount, 0)
    return Math.round((totalBookings / 7) * 100) / 100
  }

  private getSimilarDayOfWeekMetrics(metrics: HistoricalMetric[], dayOfWeek: number): HistoricalMetric[] {
    return metrics.filter(m => new Date(m.date).getDay() === dayOfWeek)
  }
}
