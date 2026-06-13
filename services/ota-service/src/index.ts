import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import { Redis } from 'ioredis';
import { loadConfig } from './config';
import { disconnectDb } from './db';
import { correlationIdMiddleware, errorHandler } from './middleware';
import { createHealthRouter } from './health';
import { createOtaRouter } from './routes/index';

const config = loadConfig();

const app = express();
app.use(helmet());
app.use(cors());
app.use(express.json());
app.use(correlationIdMiddleware);

const redis = new Redis(config.redisUrl, { lazyConnect: true });

redis.connect().catch((err: Error) => {
  console.error('[REDIS] Connection error:', err.message);
});

app.use(createHealthRouter(redis));
app.use(createOtaRouter(redis));
app.use(errorHandler);

const server = app.listen(config.port, () => {
  console.log(`[ota-service] Listening on port ${config.port}`);
});

async function shutdown(signal: string): Promise<void> {
  console.log(`[ota-service] Received ${signal}, shutting down...`);
  server.close(async () => {
    await disconnectDb();
    redis.disconnect();
    console.log('[ota-service] Graceful shutdown complete');
    process.exit(0);
  });

  setTimeout(() => {
    console.error('[ota-service] Forced shutdown after timeout');
    process.exit(1);
  }, 10000);
}

process.on('SIGTERM', () => { void shutdown('SIGTERM'); });
process.on('SIGINT', () => { void shutdown('SIGINT'); });
