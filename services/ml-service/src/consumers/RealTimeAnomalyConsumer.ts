import type { Kafka, Consumer } from 'kafkajs'
import type { PrismaClient } from '@smartflexi/shared-database'
import type { IEventPublisher } from '@smartflexi/shared-events'
import type { Logger } from '@smartflexi/shared-logger'
import { AnomalyDetector } from '../algorithms/AnomalyDetector'

export class RealTimeAnomalyConsumer {
  private consumer: Consumer | null = null
  private readonly detector = new AnomalyDetector()

  constructor(
    private readonly logger: Logger,
    private readonly kafka: Kafka,
    private readonly db: PrismaClient,
    private readonly eventPublisher: IEventPublisher,
    private readonly groupId: string,
  ) {}

  async start(): Promise<void> {
    this.consumer = this.kafka.consumer({ groupId: this.groupId })
    await this.consumer.connect()
    await this.consumer.subscribe({
      topics: ['booking.events', 'payment.events'],
      fromBeginning: false,
    })

    await this.consumer.run({
      eachMessage: async ({ topic, message }) => {
        const raw = message.value?.toString()
        if (!raw) return

        let envelope: any
        try {
          envelope = JSON.parse(raw)
        } catch {
          return
        }

        const eventType = envelope.eventType
        const payload = envelope.payload
        const hotelId = payload?.hotelId
        const organizationId = envelope.organizationId || payload?.organizationId

        if (!hotelId || !organizationId) return

        try {
          const result = this.detector.detect({
            hotelId,
            organizationId,
            eventType,
            payload,
          })

          if (result.isAnomaly) {
            this.logger.warn({ anomaly: result, hotelId }, 'Anomaly detected in stream event')

            // Save to DB
            await (this.db as any).anomalyDetection.create({
              data: {
                organizationId,
                hotelId,
                anomalyType: result.anomalyType,
                anomalyPayload: result.details,
                riskScore: result.riskScore,
                detectedAt: new Date(),
              }
            })

            // If risk score exceeds 0.7, publish event
            if (result.riskScore >= 0.7) {
              await this.eventPublisher.publish('anomaly.events', {
                eventType: 'anomaly.detected',
                aggregateId: hotelId,
                aggregateType: 'Anomaly',
                organizationId,
                payload: {
                  hotelId,
                  organizationId,
                  anomalyType: result.anomalyType,
                  riskScore: result.riskScore,
                  explanation: result.explanation,
                }
              })
            }
          }
        } catch (err) {
          this.logger.error({ err, eventType, topic }, 'Error executing real-time anomaly detection')
        }
      },
    })

    this.logger.info('Real-time anomaly consumer started in ML Service')
  }

  async stop(): Promise<void> {
    await this.consumer?.disconnect().catch(() => {})
    this.consumer = null
  }
}
