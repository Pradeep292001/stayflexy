import { Router } from 'express';
import { Redis } from 'ioredis';
import { createNotificationsRouter } from './notifications';
import templatesRouter from './templates';

export function createNotificationRouter(redis: Redis): Router {
  const router = Router();

  router.use('/notifications/templates', templatesRouter);
  router.use('/notifications', createNotificationsRouter(redis));

  return router;
}
