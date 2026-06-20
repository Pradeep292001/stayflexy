import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import type { Logger } from '@smartflexi/shared-logger';
import { createRequestLogger } from '@smartflexi/shared-logger';
import type { IEventPublisher } from '@smartflexi/shared-events';
import type Redis from 'ioredis';
import type { MobileApiConfig } from './config/index';

export function createApp(
  config: MobileApiConfig,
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
  app.use(createRequestLogger(logger));

  app.get('/health', (_req, res) => {
    res.json({ status: 'healthy' });
  });

  const router = express.Router();
  router.get('/profile', (req, res) => {
    res.json({ success: true, profile: {} });
  });
  app.use('/api/v1/mobile', router);

  app.use((_req, res) => {
    res.status(404).json({ success: false, error: { code: 'NOT_FOUND', message: 'Route not found', statusCode: 404 } });
  });

  return app;
}
