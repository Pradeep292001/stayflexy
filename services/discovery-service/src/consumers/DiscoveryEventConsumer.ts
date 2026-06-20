import type { Kafka, Consumer } from 'kafkajs'
import type { IEventPublisher } from '@smartflexi/shared-events'
import type { Logger } from '@smartflexi/shared-logger'
import type Redis from 'ioredis'

export class DiscoveryEventConsumer {
  private consumer: Consumer | null = null

  constructor(
    private readonly logger: Logger,
    private readonly kafka: Kafka,
    private readonly redis: Redis,
    private readonly eventPublisher: IEventPublisher,
    private readonly groupId: string,
  ) {}

  async start(): Promise<void> {
    this.consumer = this.kafka.consumer({ groupId: this.groupId })
    await this.consumer.connect()
    await this.consumer.subscribe({
      topics: ['recommendation.events', 'hotel.events', 'booking.events'],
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
        const organizationId = envelope.organizationId || payload?.organizationId

        if (!organizationId) return

        try {
          this.logger.info({ eventType, topic, organizationId }, 'Received event in Discovery Service')

          // Invalidate discovery caches for this organization
          const keys = await this.redis.keys(`discovery:cache:hotels:${organizationId}:*`)
          if (keys.length > 0) {
            await this.redis.del(...keys)
            this.logger.info({ count: keys.length }, 'Cleared discovery caches due to update event')
          }

          // Emit discovery.updated event
          await this.eventPublisher.publish('discovery.events', {
            eventType: 'discovery.updated',
            aggregateId: payload.id || payload.recommendationId || 'bulk',
            aggregateType: topic === 'recommendation.events' ? 'Recommendation' : (topic === 'hotel.events' ? 'Hotel' : 'Booking'),
            organizationId,
            payload: {
              timestamp: new Date().toISOString(),
              sourceTopic: topic,
              eventType,
              id: payload.id || payload.recommendationId,
            }
          })

        } catch (err) {
          this.logger.error({ err, eventType, topic }, 'Failed to process discovery update event')
        }
      },
    })

    this.logger.info('Discovery event consumer started successfully')
  }

  async stop(): Promise<void> {
    await this.consumer?.disconnect().catch(() => {})
    this.consumer = null
  }
}
