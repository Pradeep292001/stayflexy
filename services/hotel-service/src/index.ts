import { loadConfig } from './config';
import { createApp } from './app';
import { getDb } from './db';
import { HotelEventPublisher } from './events';
import Redis from 'ioredis';

async function main(): Promise<void> {
  const config = loadConfig();

  const redis = new Redis(config.redisUrl, {
    maxRetriesPerRequest: 3,
    lazyConnect: true,
  });

  await redis.connect();

  const eventPublisher = new HotelEventPublisher(redis);
  const app = createApp(redis, eventPublisher);

  const server = app.listen(config.port, () => {
    console.log(
      `[hotel-service] Running on port ${config.port} (${config.environment})`,
    );
  });

  async function shutdown(signal: string): Promise<void> {
    console.log(`[hotel-service] ${signal} received — shutting down`);
    server.close(async () => {
      try {
        await getDb().$disconnect();
        await redis.quit();
        console.log('[hotel-service] Graceful shutdown complete');
        process.exit(0);
      } catch (err) {
        console.error('[hotel-service] Shutdown error:', err);
        process.exit(1);
      }
    });
  }

  process.on('SIGTERM', () => { void shutdown('SIGTERM'); });
  process.on('SIGINT', () => { void shutdown('SIGINT'); });
}

main().catch((err) => {
  console.error('[hotel-service] Fatal startup error:', err);
  process.exit(1);
});
