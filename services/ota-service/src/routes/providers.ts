import { Router, Request, Response, NextFunction } from 'express';
import { z } from 'zod';
import { getDb } from '../db';

const router = Router();

const CreateProviderSchema = z.object({
  providerName: z.string().min(1).max(100),
  providerCode: z.string().min(1).max(50),
  description: z.string().optional(),
  webhookUrl: z.string().url().optional(),
  metadata: z.record(z.unknown()).optional(),
});

const UpdateProviderSchema = z.object({
  providerName: z.string().min(1).max(100).optional(),
  description: z.string().optional(),
  webhookUrl: z.string().url().optional().nullable(),
  metadata: z.record(z.unknown()).optional(),
});

const UpdateStatusSchema = z.object({
  status: z.enum(['ACTIVE', 'INACTIVE', 'MAINTENANCE']),
});

// GET /ota/providers
router.get('/', async (_req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const db = getDb();
    const providers = await db.oTAProvider.findMany({
      orderBy: { providerName: 'asc' },
    });
    res.json({ providers });
  } catch (err) {
    next(err);
  }
});

// POST /ota/providers
router.post('/', async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const role = req.headers['x-user-role'] as string | undefined;
    if (role !== 'SUPER_ADMIN') {
      res.status(403).json({ error: 'Forbidden: SUPER_ADMIN role required' });
      return;
    }

    const body = CreateProviderSchema.parse(req.body);
    const db = getDb();

    const provider = await db.oTAProvider.create({
      data: {
        providerName: body.providerName,
        providerCode: body.providerCode,
        description: body.description,
        webhookUrl: body.webhookUrl,
        metadata: (body.metadata as any) ?? undefined,
      },
    });

    res.status(201).json({ provider });
  } catch (err) {
    next(err);
  }
});

// GET /ota/providers/:id
router.get('/:id', async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const db = getDb();
    const provider = await db.oTAProvider.findUnique({
      where: { id: req.params['id'] },
    });
    if (!provider) {
      res.status(404).json({ error: 'Provider not found' });
      return;
    }
    res.json({ provider });
  } catch (err) {
    next(err);
  }
});

// PUT /ota/providers/:id
router.put('/:id', async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const role = req.headers['x-user-role'] as string | undefined;
    if (role !== 'SUPER_ADMIN') {
      res.status(403).json({ error: 'Forbidden: SUPER_ADMIN role required' });
      return;
    }

    const body = UpdateProviderSchema.parse(req.body);
    const db = getDb();

    const existing = await db.oTAProvider.findUnique({ where: { id: req.params['id'] } });
    if (!existing) {
      res.status(404).json({ error: 'Provider not found' });
      return;
    }

    const provider = await db.oTAProvider.update({
      where: { id: req.params['id'] },
      data: {
        ...(body.providerName !== undefined && { providerName: body.providerName }),
        ...(body.description !== undefined && { description: body.description }),
        ...(body.webhookUrl !== undefined && { webhookUrl: body.webhookUrl }),
        ...(body.metadata !== undefined && { metadata: body.metadata as any }),
      },
    });

    res.json({ provider });
  } catch (err) {
    next(err);
  }
});

// PATCH /ota/providers/:id/status
router.patch('/:id/status', async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const role = req.headers['x-user-role'] as string | undefined;
    if (role !== 'SUPER_ADMIN') {
      res.status(403).json({ error: 'Forbidden: SUPER_ADMIN role required' });
      return;
    }

    const body = UpdateStatusSchema.parse(req.body);
    const db = getDb();

    const existing = await db.oTAProvider.findUnique({ where: { id: req.params['id'] } });
    if (!existing) {
      res.status(404).json({ error: 'Provider not found' });
      return;
    }

    const provider = await db.oTAProvider.update({
      where: { id: req.params['id'] },
      data: { status: body.status },
    });

    res.json({ provider });
  } catch (err) {
    next(err);
  }
});

export default router;
