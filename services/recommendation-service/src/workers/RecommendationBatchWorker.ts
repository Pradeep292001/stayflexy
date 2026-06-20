import type { PrismaClient } from '@smartflexi/shared-database'
import type { IEventPublisher } from '@smartflexi/shared-events'
import type { Logger } from '@smartflexi/shared-logger'
import { RecommendationEngine } from '../algorithms/RecommendationEngine'

export class RecommendationBatchWorker {
  private interval: NodeJS.Timeout | null = null
  private readonly engine = new RecommendationEngine()
  private isRunning = false

  constructor(
    private readonly db: PrismaClient,
    private readonly eventPublisher: IEventPublisher,
    private readonly logger: Logger,
    private readonly intervalMs: number
  ) {}

  start(): void {
    this.logger.info({ intervalMs: this.intervalMs }, 'Recommendation batch worker started')
    // Run batch immediately on startup
    void this.runBatch()
    this.interval = setInterval(() => {
      void this.runBatch()
    }, this.intervalMs)
  }

  stop(): void {
    if (this.interval) {
      clearInterval(this.interval)
      this.interval = null
    }
    this.logger.info('Recommendation batch worker stopped')
  }

  async runBatch(): Promise<void> {
    if (this.isRunning) {
      this.logger.warn('Recommendation batch run already in progress, skipping')
      return
    }

    this.isRunning = true
    this.logger.info('Starting recommendation batch job...')

    try {
      const hotels = await (this.db as any).hotel.findMany({
        select: { id: true, organizationId: true, totalRooms: true }
      })

      this.logger.info({ hotelCount: hotels.length }, 'Fetched hotels for batch recommendations')

      for (const hotel of hotels) {
        try {
          // Fetch last 30 days of metrics
          const thirtyDaysAgo = new Date()
          thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30)

          const metrics = await (this.db as any).revenueMetric.findMany({
            where: { hotelId: hotel.id, metricDate: { gte: thirtyDaysAgo } },
            orderBy: { metricDate: 'desc' }
          })

          const avgOccupancy = metrics.length > 0
            ? metrics.reduce((sum: number, m: any) => sum + Number(m.occupancyRate), 0) / metrics.length
            : 0.60
          const avgAdr = metrics.length > 0
            ? metrics.reduce((sum: number, m: any) => sum + Number(m.adr), 0) / metrics.length
            : 100

          const totalRooms = hotel.totalRooms ?? 10
          const availableRooms = Math.max(1, Math.round(totalRooms * (1 - avgOccupancy)))

          const outputs = this.engine.generate({
            hotelId: hotel.id,
            organizationId: hotel.organizationId,
            occupancyRate: avgOccupancy,
            averageAdr: avgAdr,
            availableRooms,
            totalRooms,
          })

          for (const output of outputs) {
            // Check if same type recommendation already exists as PENDING within today, to avoid duplicates
            const existing = await (this.db as any).recommendation.findFirst({
              where: {
                hotelId: hotel.id,
                recommendationType: output.recommendationType,
                recommendationStatus: 'PENDING',
                generatedAt: { gte: new Date(new Date().setHours(0,0,0,0)) }
              }
            })

            if (existing) continue

            const created = await (this.db as any).recommendation.create({
              data: {
                organizationId: hotel.organizationId,
                hotelId: hotel.id,
                recommendationType: output.recommendationType,
                recommendationPayload: output.recommendationPayload,
                confidenceScore: output.confidenceScore,
                recommendationStatus: 'PENDING',
                explanation: output.explanation,
                expiresAt: output.expiresAt,
              }
            })

            await this.eventPublisher.publish('recommendation.events', {
              eventType: 'recommendation.generated',
              aggregateId: created.id,
              aggregateType: 'Recommendation',
              organizationId: hotel.organizationId,
              payload: {
                recommendationId: created.id,
                hotelId: hotel.id,
                organizationId: hotel.organizationId,
                type: created.recommendationType,
                confidenceScore: Number(created.confidenceScore),
              }
            })
          }
        } catch (hotelError) {
          this.logger.error({ hotelId: hotel.id, err: hotelError }, 'Failed to run recommendations for hotel')
        }
      }

      this.logger.info('Recommendation batch job completed successfully')
    } catch (error) {
      this.logger.error({ err: error }, 'Error in recommendation batch job')
    } finally {
      this.isRunning = false
    }
  }
}
