import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import type { Logger } from '@smartflexi/shared-logger';
import { createRequestLogger } from '@smartflexi/shared-logger';
import type { IEventPublisher } from '@smartflexi/shared-events';
import type Redis from 'ioredis';
import type { DeviceServiceConfig } from './config';
import { correlationMiddleware } from './middleware/correlation';
import { authMiddleware } from './middleware/auth';
import { errorHandler } from './middleware/errorHandler';
import { createHealthRouter } from './health';

export function createApp(
  config: DeviceServiceConfig,
  redis: Redis,
  eventPublisher: IEventPublisher,
  logger: Logger,
): express.Application {
  const app = express();
  app.disable('x-powered-by');
  app.use(helmet());
  app.use(cors({
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization', 'X-Correlation-Id', 'X-User-Id', 'X-Organization-Id', 'X-User-Role', 'X-Service-Key'],
  }));
  app.use(express.json({ limit: '2mb' }));
  app.use(correlationMiddleware);
  app.use(createRequestLogger(logger));

  app.use(createHealthRouter(redis));

  const router = express.Router();
  router.get('/', (_req, res) => {
    res.json({ success: true, data: [] });
  });
  app.use('/api/v1/devices', authMiddleware, router);

  app.use((_req, res) => {
    res.status(404).json({ success: false, error: { code: 'NOT_FOUND', message: 'Route not found', statusCode: 404 } });
  });

  app.use(errorHandler);

  return app;
}
