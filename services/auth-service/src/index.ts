import { loadConfig } from './config';
import { createApp } from './app';
import { getDb } from './db';
import { AuthEventPublisher } from './events';
import Redis from 'ioredis';

async function main(): Promise<void> {
  const config = loadConfig();

  const redis = new Redis(config.redisUrl, {
    maxRetriesPerRequest: 3,
    lazyConnect: true,
  });

  await redis.connect();

  const eventPublisher = new AuthEventPublisher(redis);
  const app = createApp(config, redis, eventPublisher);

  const server = app.listen(config.port, () => {
    console.log(
      `[auth-service] Running on port ${config.port} (${config.environment})`,
    );
  });

  // Graceful shutdown
  async function shutdown(signal: string): Promise<void> {
    console.log(`[auth-service] ${signal} received — shutting down`);
    server.close(async () => {
      try {
        await getDb().$disconnect();
        await redis.quit();
        console.log('[auth-service] Graceful shutdown complete');
        process.exit(0);
      } catch (err) {
        console.error('[auth-service] Shutdown error:', err);
        process.exit(1);
      }
    });
  }

  process.on('SIGTERM', () => { void shutdown('SIGTERM'); });
  process.on('SIGINT', () => { void shutdown('SIGINT'); });
}

main().catch((err) => {
  console.error('[auth-service] Fatal startup error:', err);
  process.exit(1);
});
