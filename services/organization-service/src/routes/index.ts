import { Router } from 'express';
import { createOrganizationsRouter } from './organizations';
import { createRolesRouter, createPermissionsRouter } from './roles';
import type { OrgEventPublisher } from '../events';

export function createApiRouter(eventPublisher: OrgEventPublisher): Router {
  const router = Router();
  router.use('/organizations', createOrganizationsRouter(eventPublisher));
  router.use('/roles', createRolesRouter(eventPublisher));
  router.use('/permissions', createPermissionsRouter());
  return router;
}
