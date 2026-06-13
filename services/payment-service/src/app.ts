import express, { Application } from 'express';
import cors from 'cors';
import helmet from 'helmet';
import Redis from 'ioredis';
import { PrismaClient } from '@prisma/client';
import { correlationMiddleware, errorHandler } from './middleware';
import { createHealthRouter } from './health';
import { createRouter } from './routes/index';

export function createApp(db: PrismaClient, redis: Redis): Application {
  const app = express();

  // Security
  app.use(helmet());
  app.use(cors());

  // Body parsing
  app.use(express.json());
  app.use(express.urlencoded({ extended: true }));

  // Correlation / auth headers
  app.use(correlationMiddleware);

  // Health checks (no auth required)
  app.use('/health', createHealthRouter(db, redis));

  // API routes
  app.use('/api/v1', createRouter());

  // 404 handler
  app.use((_req, res) => {
    res.status(404).json({
      success: false,
      error: { code: 'NOT_FOUND', message: 'Route not found', statusCode: 404 },
    });
  });

  // Error handler (must be last)
  app.use(errorHandler);

  return app;
}
