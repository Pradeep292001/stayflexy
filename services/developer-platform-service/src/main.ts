import './tracing'
import { loadDeveloperConfig } from './config/index'
import { createLogger } from '@smartflexi/shared-logger'
import { createEventPublisher } from '@smartflexi/shared-events'
import { getPrismaClient } from '@smartflexi/shared-database'
import Redis from 'ioredis'
import { createApp } from './app'
import { WebhookDeliveryWorker } from './workers/WebhookDeliveryWorker'

async function main(): Promise<void> {
  const config = loadDeveloperConfig()
  const logger = createLogger({
    serviceName: 'developer-platform-service',
    environment: config.NODE_ENV,
    level: config.LOG_LEVEL,
  })
  logger.info('Starting developer-platform-service...')

  const redis = new Redis(config.REDIS_URL, { maxRetriesPerRequest: 3, lazyConnect: false, enableReadyCheck: true })
  await redis.ping()
  logger.info('Redis connected')

  const eventPublisher = await createEventPublisher({
    brokers: config.KAFKA_BROKERS,
    clientId: config.KAFKA_CLIENT_ID,
    enabled: config.KAFKA_ENABLED,
  })
  logger.info({ connected: eventPublisher.isConnected() }, 'Event publisher initialized')

  const app = createApp(config, redis, eventPublisher, logger)

  let webhookWorker: WebhookDeliveryWorker | null = null
  if (config.KAFKA_ENABLED) {
    const { Kafka } = await import('kafkajs')
    const kafka = new Kafka({
      clientId: `${config.KAFKA_CLIENT_ID}-consumer`,
      brokers: config.KAFKA_BROKERS.split(',').map(b => b.trim()),
      retry: { retries: 5, initialRetryTime: 1000 },
    })
    webhookWorker = new WebhookDeliveryWorker(
      logger,
      kafka,
      getPrismaClient(config.DATABASE_URL),
      redis,
      eventPublisher,
      config.KAFKA_GROUP_ID
    )
    webhookWorker.start().catch((err: unknown) => {
      logger.error({ err }, 'Webhook delivery worker failed to start')
    })
  }

  const server = app.listen(config.PORT, () => {
    logger.info({ port: config.PORT, env: config.NODE_ENV }, 'developer-platform-service listening')
  })

  const shutdown = async (signal: string): Promise<void> => {
    logger.info({ signal }, 'Graceful shutdown initiated')
    if (webhookWorker) await webhookWorker.stop().catch(() => {})
    server.close(async () => {
      try {
        await eventPublisher.disconnect()
        await getPrismaClient().$disconnect()
        redis.disconnect()
        logger.info('developer-platform-service shut down gracefully')
        process.exit(0)
      } catch (err) {
        logger.error({ err }, 'Error during shutdown')
        process.exit(1)
      }
    })
    setTimeout(() => { logger.error('Forced shutdown after timeout'); process.exit(1) }, 15_000)
  }

  process.on('SIGTERM', () => { void shutdown('SIGTERM') })
  process.on('SIGINT', () => { void shutdown('SIGINT') })
  process.on('uncaughtException', (err) => { logger.error({ err }, 'Uncaught exception'); process.exit(1) })
  process.on('unhandledRejection', (reason) => { logger.error({ reason }, 'Unhandled rejection') })
}

main().catch((err) => {
  console.error('[developer-platform-service] Fatal startup error:', err)
  process.exit(1)
})
