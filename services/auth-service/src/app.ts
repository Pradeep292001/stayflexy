import express, { Application, Request, Response, NextFunction } from 'express';
import cors from 'cors';
import helmet from 'helmet';
import { createHealthRouter } from './health';
import { createApiRouter } from './routes/index';
import { correlationMiddleware, errorHandler } from './middleware';
import type { AuthServiceConfig } from './config';
import type { AuthEventPublisher } from './events';
import type Redis from 'ioredis';

export function createApp(
  config: AuthServiceConfig,
  redis: Redis,
  eventPublisher: AuthEventPublisher,
): Application {
  const app = express();

  // Security & parsing
  app.use(helmet());
  app.use(cors());
  app.use(express.json());

  // Correlation ID
  app.use(correlationMiddleware);

  // Health routes (no /api prefix)
  app.use('/health', createHealthRouter(redis));

  // API routes
  app.use('/', createApiRouter(config, eventPublisher));

  // 404 handler
  app.use((_req: Request, res: Response) => {
    res.status(404).json({
      success: false,
      error: {
        code: 'NOT_FOUND',
        message: 'Route not found',
        statusCode: 404,
      },
    });
  });

  // Global error handler
  app.use(
    (err: Error, req: Request, res: Response, next: NextFunction) => {
      errorHandler(err, req, res, next);
    },
  );

  return app;
}
