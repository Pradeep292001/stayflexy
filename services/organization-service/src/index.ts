import { loadConfig } from './config';
import { createApp } from './app';
import { getDb } from './db';
import { OrgEventPublisher } from './events';
import Redis from 'ioredis';

async function main(): Promise<void> {
  const config = loadConfig();

  const redis = new Redis(config.redisUrl, {
    maxRetriesPerRequest: 3,
    lazyConnect: true,
  });

  await redis.connect();

  const eventPublisher = new OrgEventPublisher(redis);
  const app = createApp(redis, eventPublisher);

  const server = app.listen(config.port, () => {
    console.log(
      `[organization-service] Running on port ${config.port} (${config.environment})`,
    );
  });

  async function shutdown(signal: string): Promise<void> {
    console.log(`[organization-service] ${signal} received — shutting down`);
    server.close(async () => {
      try {
        await getDb().$disconnect();
        await redis.quit();
        console.log('[organization-service] Graceful shutdown complete');
        process.exit(0);
      } catch (err) {
        console.error('[organization-service] Shutdown error:', err);
        process.exit(1);
      }
    });
  }

  process.on('SIGTERM', () => { void shutdown('SIGTERM'); });
  process.on('SIGINT', () => { void shutdown('SIGINT'); });
}

main().catch((err) => {
  console.error('[organization-service] Fatal startup error:', err);
  process.exit(1);
});
