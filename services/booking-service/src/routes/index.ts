import { Router } from 'express';
import { bookingsRouter } from './bookings';

export function createRouter(): Router {
  const router = Router();
  router.use('/bookings', bookingsRouter);
  return router;
}
