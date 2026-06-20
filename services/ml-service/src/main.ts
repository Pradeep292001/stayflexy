import './tracing'
import { loadMLConfig } from './config/index'
import { createLogger } from '@smartflexi/shared-logger'
import { createEventPublisher } from '@smartflexi/shared-events'
import { getPrismaClient } from '@smartflexi/shared-database'
import Redis from 'ioredis'
import { createApp } from './app'
import { RealTimeAnomalyConsumer } from './consumers/RealTimeAnomalyConsumer'

async function main(): Promise<void> {
  const config = loadMLConfig()
  const logger = createLogger({
    serviceName: 'ml-service',
    environment: config.NODE_ENV,
    level: config.LOG_LEVEL,
  })
  logger.info('Starting ml-service...')

  const redis = new Redis(config.REDIS_URL, { maxRetriesPerRequest: 3, lazyConnect: false, enableReadyCheck: true })
  await redis.ping()
  logger.info('Redis connected')

  const eventPublisher = await createEventPublisher({
    brokers: config.KAFKA_BROKERS,
    clientId: config.KAFKA_CLIENT_ID,
    enabled: config.KAFKA_ENABLED,
  })
  logger.info({ connected: eventPublisher.isConnected() }, 'Event publisher initialized')

  const db = getPrismaClient(config.DATABASE_URL)
  const app = createApp(config, redis, eventPublisher, logger)

  let anomalyConsumer: RealTimeAnomalyConsumer | null = null
  if (config.KAFKA_ENABLED) {
    const { Kafka } = await import('kafkajs')
    const kafka = new Kafka({
      clientId: `${config.KAFKA_CLIENT_ID}-consumer`,
      brokers: config.KAFKA_BROKERS.split(',').map(b => b.trim()),
      retry: { retries: 5, initialRetryTime: 1000 },
    })
    anomalyConsumer = new RealTimeAnomalyConsumer(logger, kafka, db, eventPublisher, config.KAFKA_GROUP_ID)
    anomalyConsumer.start().catch((err: unknown) => {
      logger.error({ err }, 'Real-time anomaly consumer failed to start')
    })
  }

  const server = app.listen(config.PORT, () => {
    logger.info({ port: config.PORT, env: config.NODE_ENV }, 'ml-service listening')
  })

  const shutdown = async (signal: string): Promise<void> => {
    logger.info({ signal }, 'Graceful shutdown initiated')
    if (anomalyConsumer) await anomalyConsumer.stop().catch(() => {})
    server.close(async () => {
      try {
        await eventPublisher.disconnect()
        await db.$disconnect()
        redis.disconnect()
        logger.info('ml-service shut down gracefully')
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
  console.error('[ml-service] Fatal startup error:', err)
  process.exit(1)
})
