import { loadConfig } from './config';
import { createLogger } from '@smartflexi/shared-logger';
import { createEventPublisher } from '@smartflexi/shared-events';
import { getDb } from './db';
import Redis from 'ioredis';
import { createApp } from './app';

async function main(): Promise<void> {
  const config = loadConfig();
  const logger = createLogger({
    serviceName: 'device-service',
    environment: config.environment,
    level: 'info',
  });
  logger.info('Starting device-service...');

  const redis = new Redis(config.redisUrl, { maxRetriesPerRequest: 3, lazyConnect: false, enableReadyCheck: true });
  await redis.ping();
  logger.info('Redis connected');

  const eventPublisher = await createEventPublisher({
    brokers: config.kafkaBrokers,
    clientId: 'device-service',
    enabled: true,
  });
  logger.info({ connected: eventPublisher.isConnected() }, 'Event publisher initialized');

  const app = createApp(config, redis, eventPublisher, logger);

  const server = app.listen(config.port, () => {
    logger.info({ port: config.port, env: config.environment }, 'device-service listening');
  });

  const shutdown = async (signal: string): Promise<void> => {
    logger.info({ signal }, 'Graceful shutdown initiated');
    server.close(async () => {
      try {
        await eventPublisher.disconnect();
        await getDb().$disconnect();
        redis.disconnect();
        logger.info('device-service shut down gracefully');
        process.exit(0);
      } catch (err) {
        logger.error({ err }, 'Error during shutdown');
        process.exit(1);
      }
    });
    setTimeout(() => { logger.error('Forced shutdown after timeout'); process.exit(1) }, 15_000);
  };

  process.on('SIGTERM', () => { void shutdown('SIGTERM') });
  process.on('SIGINT', () => { void shutdown('SIGINT') });
  process.on('uncaughtException', (err) => { logger.error({ err }, 'Uncaught exception'); process.exit(1) });
  process.on('unhandledRejection', (reason) => { logger.error({ reason }, 'Unhandled rejection') });
}

main().catch((err) => {
  console.error('[device-service] Fatal startup error:', err);
  process.exit(1);
});
