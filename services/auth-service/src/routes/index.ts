import { Router } from 'express';
import { createAuthRouter } from './auth';
import type { AuthServiceConfig } from '../config';
import type { AuthEventPublisher } from '../events';

export function createApiRouter(
  config: AuthServiceConfig,
  eventPublisher: AuthEventPublisher,
): Router {
  const router = Router();
  router.use('/auth', createAuthRouter(config, eventPublisher));
  return router;
}
