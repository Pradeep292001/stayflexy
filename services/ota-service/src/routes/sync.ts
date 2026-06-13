import { Router, Request, Response, NextFunction } from 'express';
import { z } from 'zod';
import { Redis } from 'ioredis';
import { getDb } from '../db';
import { publishSyncCompleted } from '../events';

const InventorySyncSchema = z.object({
  hotelId: z.string().uuid(),
  providerId: z.string().uuid(),
  organizationId: z.string().uuid(),
  startDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  endDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
});

const RateSyncSchema = z.object({
  hotelId: z.string().uuid(),
  providerId: z.string().uuid(),
  organizationId: z.string().uuid(),
  startDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  endDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
});

const ReservationSyncSchema = z.object({
  hotelId: z.string().uuid(),
  providerId: z.string().uuid(),
  organizationId: z.string().uuid(),
});

export function createSyncRouter(redis: Redis): Router {
  const router = Router();

  // POST /ota/sync/inventory
  router.post('/inventory', async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const userId = req.headers['x-user-id'] as string | undefined ?? 'system';
      const body = InventorySyncSchema.parse(req.body);
      const db = getDb();

      const idempotencyKey = `${body.hotelId}:${body.providerId}:INVENTORY_PUSH:${body.startDate}:${body.endDate}`;
      const startTime = Date.now();

      // Check for existing job with same idempotency key
      const existingJob = await db.syncJob.findUnique({ where: { idempotencyKey } });
      if (existingJob && (existingJob.syncStatus === 'PENDING' || existingJob.syncStatus === 'RUNNING')) {
        res.status(200).json({ syncJob: existingJob, message: 'Existing job returned' });
        return;
      }

      // Create SyncJob
      const syncJob = await db.syncJob.create({
        data: {
          organizationId: body.organizationId,
          hotelId: body.hotelId,
          providerId: body.providerId,
          syncType: 'INVENTORY_PUSH',
          syncStatus: 'PENDING',
          idempotencyKey,
          createdById: userId,
          startedAt: new Date(),
        },
      });

      // Create SYNC_STARTED event
      await db.syncEvent.create({
        data: {
          syncJobId: syncJob.id,
          eventType: 'SYNC_STARTED',
          payload: { startDate: body.startDate, endDate: body.endDate },
          processingStatus: 'RUNNING',
        },
      });

      // Transition to RUNNING
      await db.syncJob.update({
        where: { id: syncJob.id },
        data: { syncStatus: 'RUNNING' },
      });

      // Update OTAMapping lastSyncedAt and syncStatus
      await db.oTAMapping.updateMany({
        where: { hotelId: body.hotelId, providerId: body.providerId, isActive: true },
        data: { syncStatus: 'RUNNING', lastSyncedAt: new Date() },
      });

      const durationMs = Date.now() - startTime;

      // Transition to SUCCESS
      const completedJob = await db.syncJob.update({
        where: { id: syncJob.id },
        data: { syncStatus: 'SUCCESS', completedAt: new Date() },
      });

      // Update OTAMapping to SUCCESS
      await db.oTAMapping.updateMany({
        where: { hotelId: body.hotelId, providerId: body.providerId, isActive: true },
        data: { syncStatus: 'SUCCESS', lastSyncedAt: new Date() },
      });

      // Create SYNC_COMPLETED event
      await db.syncEvent.create({
        data: {
          syncJobId: syncJob.id,
          eventType: 'SYNC_COMPLETED',
          payload: { durationMs, recordsProcessed: 0, recordsFailed: 0 },
          processingStatus: 'SUCCESS',
        },
      });

      // Publish ota.sync.completed event
      await publishSyncCompleted(redis, body.organizationId, {
        syncJobId: syncJob.id,
        hotelId: body.hotelId,
        providerId: body.providerId,
        syncType: 'INVENTORY_PUSH',
        recordsProcessed: 0,
        recordsFailed: 0,
        durationMs,
      });

      res.status(201).json({ syncJob: completedJob });
    } catch (err) {
      next(err);
    }
  });

  // POST /ota/sync/rates
  router.post('/rates', async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const userId = req.headers['x-user-id'] as string | undefined ?? 'system';
      const body = RateSyncSchema.parse(req.body);
      const db = getDb();

      const idempotencyKey = `${body.hotelId}:${body.providerId}:RATE_PUSH:${body.startDate}:${body.endDate}`;
      const startTime = Date.now();

      const existingJob = await db.syncJob.findUnique({ where: { idempotencyKey } });
      if (existingJob && (existingJob.syncStatus === 'PENDING' || existingJob.syncStatus === 'RUNNING')) {
        res.status(200).json({ syncJob: existingJob, message: 'Existing job returned' });
        return;
      }

      const syncJob = await db.syncJob.create({
        data: {
          organizationId: body.organizationId,
          hotelId: body.hotelId,
          providerId: body.providerId,
          syncType: 'RATE_PUSH',
          syncStatus: 'PENDING',
          idempotencyKey,
          createdById: userId,
          startedAt: new Date(),
        },
      });

      await db.syncEvent.create({
        data: {
          syncJobId: syncJob.id,
          eventType: 'SYNC_STARTED',
          payload: { startDate: body.startDate, endDate: body.endDate },
          processingStatus: 'RUNNING',
        },
      });

      await db.syncJob.update({
        where: { id: syncJob.id },
        data: { syncStatus: 'RUNNING' },
      });

      await db.oTAMapping.updateMany({
        where: { hotelId: body.hotelId, providerId: body.providerId, isActive: true },
        data: { syncStatus: 'RUNNING', lastSyncedAt: new Date() },
      });

      const durationMs = Date.now() - startTime;

      const completedJob = await db.syncJob.update({
        where: { id: syncJob.id },
        data: { syncStatus: 'SUCCESS', completedAt: new Date() },
      });

      await db.oTAMapping.updateMany({
        where: { hotelId: body.hotelId, providerId: body.providerId, isActive: true },
        data: { syncStatus: 'SUCCESS', lastSyncedAt: new Date() },
      });

      await db.syncEvent.create({
        data: {
          syncJobId: syncJob.id,
          eventType: 'SYNC_COMPLETED',
          payload: { durationMs, recordsProcessed: 0, recordsFailed: 0 },
          processingStatus: 'SUCCESS',
        },
      });

      await publishSyncCompleted(redis, body.organizationId, {
        syncJobId: syncJob.id,
        hotelId: body.hotelId,
        providerId: body.providerId,
        syncType: 'RATE_PUSH',
        recordsProcessed: 0,
        recordsFailed: 0,
        durationMs,
      });

      res.status(201).json({ syncJob: completedJob });
    } catch (err) {
      next(err);
    }
  });

  // POST /ota/sync/reservations
  router.post('/reservations', async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const userId = req.headers['x-user-id'] as string | undefined ?? 'system';
      const body = ReservationSyncSchema.parse(req.body);
      const db = getDb();

      const idempotencyKey = `${body.hotelId}:${body.providerId}:RESERVATION_PULL:${new Date().toISOString().split('T')[0] ?? ''}`;
      const startTime = Date.now();

      const existingJob = await db.syncJob.findUnique({ where: { idempotencyKey } });
      if (existingJob && (existingJob.syncStatus === 'PENDING' || existingJob.syncStatus === 'RUNNING')) {
        res.status(200).json({ syncJob: existingJob, message: 'Existing job returned' });
        return;
      }

      const syncJob = await db.syncJob.create({
        data: {
          organizationId: body.organizationId,
          hotelId: body.hotelId,
          providerId: body.providerId,
          syncType: 'RESERVATION_PULL',
          syncStatus: 'PENDING',
          idempotencyKey,
          createdById: userId,
          startedAt: new Date(),
        },
      });

      await db.syncEvent.create({
        data: {
          syncJobId: syncJob.id,
          eventType: 'SYNC_STARTED',
          payload: { hotelId: body.hotelId, providerId: body.providerId },
          processingStatus: 'RUNNING',
        },
      });

      await db.syncJob.update({
        where: { id: syncJob.id },
        data: { syncStatus: 'RUNNING' },
      });

      const durationMs = Date.now() - startTime;

      const completedJob = await db.syncJob.update({
        where: { id: syncJob.id },
        data: { syncStatus: 'SUCCESS', completedAt: new Date() },
      });

      await db.syncEvent.create({
        data: {
          syncJobId: syncJob.id,
          eventType: 'SYNC_COMPLETED',
          payload: { durationMs, reservationsPulled: 0 },
          processingStatus: 'SUCCESS',
        },
      });

      await publishSyncCompleted(redis, body.organizationId, {
        syncJobId: syncJob.id,
        hotelId: body.hotelId,
        providerId: body.providerId,
        syncType: 'RESERVATION_PULL',
        recordsProcessed: 0,
        recordsFailed: 0,
        durationMs,
      });

      res.status(201).json({ syncJob: completedJob });
    } catch (err) {
      next(err);
    }
  });

  // GET /ota/sync/status
  router.get('/status', async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const hotelId = req.query['hotelId'] as string | undefined;
      const providerId = req.query['providerId'] as string | undefined;

      if (!hotelId) {
        res.status(400).json({ error: 'hotelId query parameter is required' });
        return;
      }

      const db = getDb();
      const syncJobs = await db.syncJob.findMany({
        where: {
          hotelId,
          ...(providerId ? { providerId } : {}),
        },
        orderBy: { createdAt: 'desc' },
        take: 20,
        include: {
          events: { orderBy: { createdAt: 'desc' }, take: 5 },
          provider: { select: { providerName: true, providerCode: true } },
        },
      });

      res.json({ syncJobs });
    } catch (err) {
      next(err);
    }
  });

  return router;
}
