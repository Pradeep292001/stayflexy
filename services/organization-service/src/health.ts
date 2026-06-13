import { Router, Request, Response } from 'express';
import { getDb } from './db';
import type Redis from 'ioredis';

export function createHealthRouter(redis: Redis): Router {
  const router = Router();

  router.get('/live', (_req: Request, res: Response) => {
    res.status(200).json({ status: 'ok', timestamp: new Date().toISOString() });
  });

  router.get('/ready', async (_req: Request, res: Response) => {
    const checks: Record<string, string> = {};
    let healthy = true;

    try {
      await getDb().$queryRaw`SELECT 1`;
      checks['database'] = 'ok';
    } catch {
      checks['database'] = 'error';
      healthy = false;
    }

    try {
      await redis.ping();
      checks['redis'] = 'ok';
    } catch {
      checks['redis'] = 'error';
      healthy = false;
    }

    res.status(healthy ? 200 : 503).json({
      status: healthy ? 'ready' : 'not ready',
      checks,
      timestamp: new Date().toISOString(),
    });
  });

  router.get('/status', (_req: Request, res: Response) => {
    res.status(200).json({
      service: 'organization-service',
      version: '2.0.0',
      uptime: process.uptime(),
      timestamp: new Date().toISOString(),
    });
  });

  return router;
}
