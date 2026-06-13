import { Router } from 'express';
import analyticsRouter from './analytics';
import revenueRouter from './revenue';

export function createAnalyticsRouter(): Router {
  const router = Router();

  router.use('/analytics', analyticsRouter);
  router.use('/revenue', revenueRouter);

  return router;
}
