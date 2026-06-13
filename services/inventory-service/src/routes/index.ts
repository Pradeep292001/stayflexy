import { Router } from 'express';
import { inventoryRouter } from './inventory';

export function createRouter(): Router {
  const router = Router();
  router.use('/inventory', inventoryRouter);
  return router;
}

// Legacy export for backwards compatibility with app.ts
export { createRouter as apiRouter };
