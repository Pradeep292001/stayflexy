import { Router, Request, Response } from 'express';
import { PrismaClient } from '@prisma/client';
import Redis from 'ioredis';

export function createHealthRouter(db: PrismaClient, redis: Redis): Router {
  const router = Router();

  router.get('/live', (_req: Request, res: Response) => {
    res.status(200).json({ status: 'ok', service: 'payment-service' });
  });

  router.get('/ready', async (_req: Request, res: Response) => {
    try {
      await db.$queryRaw`SELECT 1`;
      await redis.ping();
      res.status(200).json({ status: 'ready', service: 'payment-service' });
    } catch {
      res.status(503).json({ status: 'not ready', error: 'Dependency unavailable' });
    }
  });

  router.get('/status', async (_req: Request, res: Response) => {
    let dbStatus = 'ok';
    let redisStatus = 'ok';

    try {
      await db.$queryRaw`SELECT 1`;
    } catch {
      dbStatus = 'error';
    }

    try {
      await redis.ping();
    } catch {
      redisStatus = 'error';
    }

    res.status(200).json({
      service: 'payment-service',
      version: '2.0.0',
      uptime: process.uptime(),
      database: dbStatus,
      redis: redisStatus,
      timestamp: new Date().toISOString(),
    });
  });

  return router;
}
