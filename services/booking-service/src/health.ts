import { Router, Request, Response } from 'express';
import { getDb } from './db';

export function createHealthRouter(): Router {
  const router = Router();

  router.get('/live', (_req: Request, res: Response) => {
    res.status(200).json({ status: 'ok', service: 'booking-service' });
  });

  router.get('/ready', async (_req: Request, res: Response) => {
    try {
      await getDb().$queryRaw`SELECT 1`;
      res.status(200).json({ status: 'ready', service: 'booking-service' });
    } catch {
      res.status(503).json({ status: 'not ready', error: 'Database unavailable' });
    }
  });

  router.get('/status', async (_req: Request, res: Response) => {
    let dbStatus = 'ok';
    try {
      await getDb().$queryRaw`SELECT 1`;
    } catch {
      dbStatus = 'error';
    }

    res.status(200).json({
      service: 'booking-service',
      version: '2.0.0',
      uptime: process.uptime(),
      database: dbStatus,
      timestamp: new Date().toISOString(),
    });
  });

  return router;
}
