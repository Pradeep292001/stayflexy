import { Router, Request, Response, NextFunction } from 'express';
import { z } from 'zod';
import { Redis } from 'ioredis';
import { getDb } from '../db';
import { getEventPublisher } from '../events';

// NotificationType enum from system.prisma: EMAIL | SMS | WHATSAPP | IN_APP | PUSH
// DeliveryStatus enum: PENDING | QUEUED | SENT | DELIVERED | FAILED | CANCELLED

const NotificationTypeEnum = z.enum(['EMAIL', 'SMS', 'WHATSAPP', 'IN_APP', 'PUSH']);
const DeliveryStatusEnum = z.enum([
  'PENDING',
  'QUEUED',
  'SENT',
  'DELIVERED',
  'FAILED',
  'CANCELLED',
]);

const CreateNotificationSchema = z.object({
  organizationId: z.string().uuid(),
  hotelId: z.string().uuid().optional(),
  notificationType: NotificationTypeEnum,
  recipient: z.string().min(1).max(255),
  subject: z.string().max(500).optional(),
  message: z.string().min(1),
  templateId: z.string().uuid().optional(),
  scheduledAt: z.string().datetime().optional(),
  metadata: z.record(z.unknown()).optional(),
});

const UpdateStatusSchema = z.object({
  deliveryStatus: DeliveryStatusEnum,
  failedReason: z.string().max(1000).optional(),
});

export function createNotificationsRouter(redis: Redis): Router {
  const router = Router();

  // GET /notifications
  router.get('/', async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const orgId = req.headers['x-organization-id'] as string | undefined;
      const userId = req.query['userId'] as string | undefined;
      const status = req.query['status'] as string | undefined;
      const page = parseInt(req.query['page'] as string ?? '1', 10);
      const limit = Math.min(parseInt(req.query['limit'] as string ?? '20', 10), 100);
      const skip = (page - 1) * limit;

      const db = getDb();

      const where = {
        ...(orgId ? { organizationId: orgId } : {}),
        ...(userId ? { recipient: userId } : {}),
        ...(status
          ? { deliveryStatus: status as 'PENDING' | 'QUEUED' | 'SENT' | 'DELIVERED' | 'FAILED' | 'CANCELLED' }
          : {}),
      };

      const [notifications, total] = await Promise.all([
        db.notification.findMany({
          where,
          orderBy: { createdAt: 'desc' },
          skip,
          take: limit,
        }),
        db.notification.count({ where }),
      ]);

      res.json({
        notifications,
        pagination: { page, limit, total, totalPages: Math.ceil(total / limit) },
      });
    } catch (err) {
      next(err);
    }
  });

  // POST /notifications
  router.post('/', async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const orgId = req.headers['x-organization-id'] as string | undefined;
      const body = CreateNotificationSchema.parse(req.body);
      const db = getDb();
      const publisher = getEventPublisher(redis);

      const notification = await db.notification.create({
        data: {
          organizationId: orgId ?? body.organizationId,
          hotelId: body.hotelId ?? null,
          notificationType: body.notificationType,
          recipient: body.recipient,
          subject: body.subject ?? null,
          message: body.message,
          deliveryStatus: 'SENT',
          deliveredAt: new Date(),
          scheduledAt: body.scheduledAt ? new Date(body.scheduledAt) : null,
          metadata: (body.metadata as any) ?? null,
        },
      });

      await publisher.publish(
        'notification.sent',
        notification.id,
        'Notification',
        orgId ?? body.organizationId,
        {
          notificationId: notification.id,
          recipientId: body.recipient,
          channel: body.notificationType,
          subject: body.subject ?? '',
          sentAt: new Date().toISOString(),
        }
      );

      res.status(201).json({ notification });
    } catch (err) {
      next(err);
    }
  });

  // GET /notifications/:id
  router.get('/:id', async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const orgId = req.headers['x-organization-id'] as string | undefined;
      const db = getDb();

      const notification = await db.notification.findUnique({
        where: { id: req.params['id'] },
      });

      if (!notification) {
        res.status(404).json({ error: 'Notification not found' });
        return;
      }

      if (orgId && notification.organizationId !== orgId) {
        res.status(403).json({ error: 'Forbidden' });
        return;
      }

      res.json({ notification });
    } catch (err) {
      next(err);
    }
  });

  // PATCH /notifications/:id/status
  router.patch(
    '/:id/status',
    async (req: Request, res: Response, next: NextFunction): Promise<void> => {
      try {
        const orgId = req.headers['x-organization-id'] as string | undefined;
        const body = UpdateStatusSchema.parse(req.body);
        const db = getDb();

        const existing = await db.notification.findUnique({
          where: { id: req.params['id'] },
        });

        if (!existing) {
          res.status(404).json({ error: 'Notification not found' });
          return;
        }

        if (orgId && existing.organizationId !== orgId) {
          res.status(403).json({ error: 'Forbidden' });
          return;
        }

        const notification = await db.notification.update({
          where: { id: req.params['id'] },
          data: {
            deliveryStatus: body.deliveryStatus,
            ...(body.failedReason !== undefined && { failedReason: body.failedReason }),
            ...(body.deliveryStatus === 'DELIVERED' && { deliveredAt: new Date() }),
          },
        });

        res.json({ notification });
      } catch (err) {
        next(err);
      }
    }
  );

  return router;
}
