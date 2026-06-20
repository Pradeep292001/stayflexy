import type { Kafka, Consumer } from 'kafkajs'
import type { PrismaClient } from '@smartflexi/shared-database'
import type { IEventPublisher } from '@smartflexi/shared-events'
import type { Logger } from '@smartflexi/shared-logger'
import type Redis from 'ioredis'
import { SearchIndex } from '../indexing/SearchIndex'

export class RealTimeIndexConsumer {
  private consumer: Consumer | null = null
  private readonly searchIndex: SearchIndex

  constructor(
    private readonly logger: Logger,
    private readonly kafka: Kafka,
    private readonly db: PrismaClient,
    private readonly redis: Redis,
    private readonly eventPublisher: IEventPublisher,
    private readonly groupId: string,
  ) {
    this.searchIndex = new SearchIndex(db, redis, logger)
  }

  async start(): Promise<void> {
    this.consumer = this.kafka.consumer({ groupId: this.groupId })
    await this.consumer.connect()
    await this.consumer.subscribe({
      topics: ['hotel.events', 'booking.events'],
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
          this.logger.info({ eventType, topic }, 'Received indexing event in Search Service')

          if (topic === 'hotel.events') {
            await this.searchIndex.indexHotel(payload)
            // Clear hotel search cache
            const keys = await this.redis.keys(`search:cache:hotels:${organizationId}:*`)
            if (keys.length > 0) {
              await this.redis.del(...keys)
            }
          }

          if (topic === 'booking.events') {
            await this.searchIndex.indexBooking(payload)
            
            // Invalidate booking search cache
            const keys = await this.redis.keys(`search:cache:bookings:${organizationId}:*`)
            if (keys.length > 0) {
              await this.redis.del(...keys)
            }

            // Also index guest if guest details are present in booking payload
            if (payload.guests && Array.isArray(payload.guests)) {
              for (const guest of payload.guests) {
                await this.searchIndex.indexGuest({
                  id: guest.id,
                  bookingId: payload.id,
                  firstName: guest.firstName,
                  lastName: guest.lastName,
                  email: guest.email,
                  phone: guest.phone,
                })
              }
            }
          }

          // Emit search.index.updated event
          await this.eventPublisher.publish('search.events', {
            eventType: 'search.index.updated',
            aggregateId: payload.id || 'bulk',
            aggregateType: topic === 'hotel.events' ? 'Hotel' : 'Booking',
            organizationId,
            payload: {
              timestamp: new Date().toISOString(),
              indexedType: topic === 'hotel.events' ? 'HOTEL' : 'BOOKING',
              id: payload.id,
            }
          })

        } catch (err) {
          this.logger.error({ err, eventType, topic }, 'Failed to process indexing event')
        }
      },
    })

    this.logger.info('Real-time search index consumer started')
  }

  async stop(): Promise<void> {
    await this.consumer?.disconnect().catch(() => {})
    this.consumer = null
  }
}
