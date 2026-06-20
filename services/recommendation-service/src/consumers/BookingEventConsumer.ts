import type { Kafka, Consumer } from 'kafkajs'
import type { Logger } from '@smartflexi/shared-logger'
import type Redis from 'ioredis'

export class BookingEventConsumer {
  private consumer: Consumer | null = null

  constructor(
    private readonly logger: Logger,
    private readonly kafka: Kafka,
    private readonly redis: Redis,
    private readonly groupId: string,
  ) {}

  async start(): Promise<void> {
    this.consumer = this.kafka.consumer({ groupId: this.groupId })
    await this.consumer.connect()
    await this.consumer.subscribe({
      topics: ['booking.events'],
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

        if (!hotelId) return

        try {
          this.logger.info({ eventType, hotelId, topic }, 'Received booking event in Recommendation Service')
          
          // Pattern-based invalidate for recommendation keys of this hotel
          const keys = await this.redis.keys(`recommendations:${hotelId}:*`)
          if (keys.length > 0) {
            await this.redis.del(...keys)
            this.logger.info({ hotelId, count: keys.length }, 'Cleared recommendation cache keys due to booking event')
          }
        } catch (err) {
          this.logger.error({ err, eventType, topic }, 'Booking event consumer processing error in Recommendation Service')
        }
      },
    })

    this.logger.info('Booking event consumer started in Recommendation Service')
  }

  async stop(): Promise<void> {
    await this.consumer?.disconnect().catch(() => {})
    this.consumer = null
  }
}
