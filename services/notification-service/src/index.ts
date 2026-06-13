import { Redis } from 'ioredis';
import { loadConfig } from './config';
import { disconnectDb } from './db';
import { createApp } from './app';

async function main(): Promise<void> {
  const config = loadConfig();

  const redis = new Redis(config.redisUrl, { lazyConnect: true });

  redis.on('error', (err: Error) => {
    console.error('[REDIS] Connection error:', err.message);
  });

  await redis.connect();

  const app = createApp(redis);

  const server = app.listen(config.port, () => {
    console.log(`[notification-service] v2.0.0 listening on port ${config.port}`);
  });

  async function shutdown(signal: string): Promise<void> {
    console.log(`[notification-service] Received ${signal}, shutting down...`);
    server.close(async () => {
      await disconnectDb();
      redis.disconnect();
      console.log('[notification-service] Graceful shutdown complete');
      process.exit(0);
    });

    setTimeout(() => {
      console.error('[notification-service] Forced shutdown after timeout');
      process.exit(1);
    }, 10000);
  }

  process.on('SIGTERM', () => { void shutdown('SIGTERM'); });
  process.on('SIGINT', () => { void shutdown('SIGINT'); });
}

main().catch((err: Error) => {
  console.error('[notification-service] Startup error:', err.message);
  process.exit(1);
});
