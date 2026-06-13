import express, { Application, Request, Response, NextFunction } from 'express';
import cors from 'cors';
import helmet from 'helmet';
import { createHealthRouter } from './health';
import { createApiRouter } from './routes/index';
import { correlationMiddleware, errorHandler } from './middleware';
import type { HotelEventPublisher } from './events';
import type Redis from 'ioredis';

export function createApp(
  redis: Redis,
  eventPublisher: HotelEventPublisher,
): Application {
  const app = express();

  app.disable('x-powered-by');
  app.use(helmet());
  app.use(cors());
  app.use(express.json({ limit: '5mb' }));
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
