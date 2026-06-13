import { Router, Request, Response } from 'express';
import { getDb } from './db';
import { Redis } from 'ioredis';

export function createHealthRouter(redis: Redis): Router {
  const router = Router();

  router.get('/health/live', (_req: Request, res: Response): void => {
    res.status(200).json({ status: 'ok' });
  });

  router.get('/health/ready', async (_req: Request, res: Response): Promise<void> => {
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

    res.status(healthy ? 200 : 503).json({ status: healthy ? 'ready' : 'not ready', checks });
  });

  router.get('/health/status', async (_req: Request, res: Response): Promise<void> => {
    const checks: Record<string, unknown> = {};
    let healthy = true;

    try {
      const start = Date.now();
      await getDb().$queryRaw`SELECT 1`;
      checks['database'] = { status: 'ok', latencyMs: Date.now() - start };
    } catch (err) {
      checks['database'] = { status: 'error', error: (err as Error).message };
      healthy = false;
    }

    try {
      const start = Date.now();
      await redis.ping();
      checks['redis'] = { status: 'ok', latencyMs: Date.now() - start };
    } catch (err) {
      checks['redis'] = { status: 'error', error: (err as Error).message };
      healthy = false;
    }

    res.status(healthy ? 200 : 503).json({
      service: 'notification-service',
      version: '2.0.0',
      status: healthy ? 'healthy' : 'degraded',
      timestamp: new Date().toISOString(),
      checks,
    });
  });

  return router;
}
