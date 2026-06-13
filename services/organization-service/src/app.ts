import express, { Application, Request, Response, NextFunction } from 'express';
import cors from 'cors';
import helmet from 'helmet';
import { createHealthRouter } from './health';
import { createApiRouter } from './routes/index';
import { correlationMiddleware, errorHandler } from './middleware';
import type { OrgEventPublisher } from './events';
import type Redis from 'ioredis';

export function createApp(
  redis: Redis,
  eventPublisher: OrgEventPublisher,
): Application {
  const app = express();

  app.use(helmet());
  app.use(cors());
  app.use(express.json());
  app.use(correlationMiddleware);

  app.use('/health', createHealthRouter(redis));
  app.use('/', createApiRouter(eventPublisher));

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

  app.use(
    (err: Error, req: Request, res: Response, next: NextFunction) => {
      errorHandler(err, req, res, next);
    },
  );

  return app;
}
