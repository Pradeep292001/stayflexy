import { Router } from 'express';
import { paymentsRouter } from './payments';
import { invoicesRouter } from './invoices';
import { billingRouter } from './billing';

export function createRouter(): Router {
  const router = Router();

  router.use('/payments', paymentsRouter);
  router.use('/invoices', invoicesRouter);
  router.use('/billing', billingRouter);

  return router;
}
