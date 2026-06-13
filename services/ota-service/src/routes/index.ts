import { Router } from 'express';
import { Redis } from 'ioredis';
import providersRouter from './providers';
import mappingsRouter from './mappings';
import reservationsRouter from './reservations';
import { createSyncRouter } from './sync';

export function createOtaRouter(redis: Redis): Router {
  const router = Router();

  router.use('/ota/providers', providersRouter);
  router.use('/ota/mappings', mappingsRouter);
  router.use('/ota/sync', createSyncRouter(redis));
  router.use('/ota/reservations', reservationsRouter);

  return router;
}
