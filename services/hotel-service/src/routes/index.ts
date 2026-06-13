import { Router } from 'express';
import { createHotelsRouter } from './hotels';
import { createRoomsRouter } from './rooms';
import { createRoomTypesRouter } from './room-types';
import type { HotelEventPublisher } from '../events';

export function createApiRouter(eventPublisher: HotelEventPublisher): Router {
  const router = Router();
  router.use('/hotels', createHotelsRouter(eventPublisher));
  router.use('/rooms', createRoomsRouter(eventPublisher));
  router.use('/room-types', createRoomTypesRouter(eventPublisher));
  return router;
}
