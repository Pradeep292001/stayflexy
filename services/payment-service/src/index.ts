import Redis from 'ioredis';
import { loadConfig } from './config';
import { createApp } from './app';
import { getDb, disconnectDb } from './db';
import { getEventPublisher } from './events';

async function main(): Promise<void> {
  const config = loadConfig();
  const db = getDb();

  const redis = new Redis(config.redisUrl, {
    lazyConnect: true,
    maxRetriesPerRequest: 3,
  });

  redis.on('error', (err: Error) => {
    console.error('[payment-service] Redis error:', err.message);
  });

  await redis.connect();

  const publisher = getEventPublisher(config.redisUrl);
  await publisher.connect();

  const app = createApp(db, redis);

  const server = app.listen(config.port, () => {
    console.log(`[payment-service] Listening on port ${config.port} (${config.nodeEnv})`);
  });

  const shutdown = async (signal: string): Promise<void> => {
    console.log(`[payment-service] ${signal} received, shutting down gracefully...`);
    server.close(async () => {
      await publisher.disconnect();
      await redis.quit();
      await disconnectDb();
      console.log('[payment-service] Shutdown complete');
      process.exit(0);
    });
  };

  process.on('SIGTERM', () => void shutdown('SIGTERM'));
  process.on('SIGINT', () => void shutdown('SIGINT'));
}

main().catch((err: unknown) => {
  console.error('[payment-service] Fatal startup error:', err);
  process.exit(1);
});
