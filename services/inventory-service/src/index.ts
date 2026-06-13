import { loadConfig } from './config';
import { createApp } from './app';
import { disconnectDb } from './db';
import { getEventPublisher } from './events';

async function main(): Promise<void> {
  const config = loadConfig();
  const app = createApp();

  const publisher = getEventPublisher(config.redisUrl);
  await publisher.connect();

  const server = app.listen(config.port, () => {
    console.log(`[inventory-service] Listening on port ${config.port} (${config.nodeEnv})`);
  });

  const shutdown = async (signal: string): Promise<void> => {
    console.log(`[inventory-service] ${signal} received, shutting down gracefully...`);
    server.close(async () => {
      await publisher.disconnect();
      await disconnectDb();
      console.log('[inventory-service] Shutdown complete');
      process.exit(0);
    });
  };

  process.on('SIGTERM', () => void shutdown('SIGTERM'));
  process.on('SIGINT', () => void shutdown('SIGINT'));
}

main().catch((err: unknown) => {
  console.error('[inventory-service] Fatal startup error:', err);
  process.exit(1);
});
