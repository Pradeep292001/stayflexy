import type { PrismaClient } from '@smartflexi/shared-database'
import type { ForecastDataPointProps } from '../../algorithms/ForecastEngine'

type AnyClient = PrismaClient & Record<string, any>

export class PrismaForecastRepository {
  private get repo() { return (this.db as AnyClient)['forecastDataPoint'] }

  constructor(private readonly db: PrismaClient) {}

  async findByHotelAndDate(hotelId: string, forecastDate: string): Promise<any | null> {
    const raw = await this.repo.findUnique({ where: { hotelId_forecastDate: { hotelId, forecastDate } } })
    return raw
  }

  async findByHotelAndDateRange(hotelId: string, from: string, to: string): Promise<any[]> {
    const rows = await this.repo.findMany({
      where: { hotelId, forecastDate: { gte: from, lte: to } },
      orderBy: { forecastDate: 'asc' },
    })
    return rows
  }

  async upsertMany(data: Omit<ForecastDataPointProps, 'id' | 'createdAt' | 'updatedAt'>[]): Promise<number> {
    let count = 0
    for (const d of data) {
      await this.repo.upsert({
        where: { hotelId_forecastDate: { hotelId: d.hotelId, forecastDate: d.forecastDate } },
        create: d as any,
        update: {
          projectedOccupancy: d.projectedOccupancy,
          projectedAdr: d.projectedAdr,
          projectedRevPar: d.projectedRevPar,
          confidence: d.confidence,
          bookingVelocity: d.bookingVelocity,
          competitorRateIndex: d.competitorRateIndex,
          eventImpact: d.eventImpact || {},
          forecastedBy: d.forecastedBy,
        },
      })
      count++
    }
    return count
  }
}
