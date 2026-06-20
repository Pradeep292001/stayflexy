import { Router, Request, Response, NextFunction } from 'express';
import { z } from 'zod';
import { getDb } from '../db';

const router = Router();

const CreateMappingSchema = z.object({
  organizationId: z.string().uuid(),
  hotelId: z.string().uuid(),
  roomTypeId: z.string().uuid().optional(),
  providerId: z.string().uuid(),
  externalHotelId: z.string().min(1).max(200),
  externalRoomTypeId: z.string().max(200).optional(),
  metadata: z.record(z.unknown()).optional(),
});

const UpdateMappingSchema = z.object({
  externalHotelId: z.string().min(1).max(200).optional(),
  externalRoomTypeId: z.string().max(200).optional().nullable(),
  isActive: z.boolean().optional(),
  metadata: z.record(z.unknown()).optional(),
});

// GET /ota/mappings
router.get('/', async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const organizationId = req.query['organizationId'] as string | undefined;
    const hotelId = req.query['hotelId'] as string | undefined;

    if (!organizationId || !hotelId) {
      res.status(400).json({ error: 'organizationId and hotelId query parameters are required' });
      return;
    }

    const db = getDb();
    const mappings = await db.oTAMapping.findMany({
      where: { organizationId, hotelId },
      include: { provider: true },
      orderBy: { createdAt: 'desc' },
    });

    res.json({ mappings });
  } catch (err) {
    next(err);
  }
});

// POST /ota/mappings
router.post('/', async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const body = CreateMappingSchema.parse(req.body);
    const db = getDb();

    // Check @@unique([hotelId, providerId, externalHotelId]) constraint
    const existing = await db.oTAMapping.findFirst({
      where: {
        hotelId: body.hotelId,
        providerId: body.providerId,
        externalHotelId: body.externalHotelId,
      },
    });

    if (existing) {
      res.status(409).json({
        error: 'Mapping already exists for this hotel/provider/externalHotelId combination',
        existingId: existing.id,
      });
      return;
    }

    const mapping = await db.oTAMapping.create({
      data: {
        organizationId: body.organizationId,
        hotelId: body.hotelId,
        roomTypeId: body.roomTypeId,
        providerId: body.providerId,
        externalHotelId: body.externalHotelId,
        externalRoomTypeId: body.externalRoomTypeId,
        metadata: (body.metadata as any) ?? undefined,
      },
      include: { provider: true },
    });

    res.status(201).json({ mapping });
  } catch (err) {
    next(err);
  }
});

// GET /ota/mappings/:id
router.get('/:id', async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const db = getDb();
    const mapping = await db.oTAMapping.findUnique({
      where: { id: req.params['id'] },
      include: { provider: true },
    });

    if (!mapping) {
      res.status(404).json({ error: 'Mapping not found' });
      return;
    }

    res.json({ mapping });
  } catch (err) {
    next(err);
  }
});

// PUT /ota/mappings/:id
router.put('/:id', async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const body = UpdateMappingSchema.parse(req.body);
    const db = getDb();

    const existing = await db.oTAMapping.findUnique({ where: { id: req.params['id'] } });
    if (!existing) {
      res.status(404).json({ error: 'Mapping not found' });
      return;
    }

    const mapping = await db.oTAMapping.update({
      where: { id: req.params['id'] },
      data: {
        ...(body.externalHotelId !== undefined && { externalHotelId: body.externalHotelId }),
        ...(body.externalRoomTypeId !== undefined && { externalRoomTypeId: body.externalRoomTypeId }),
        ...(body.isActive !== undefined && { isActive: body.isActive }),
        ...(body.metadata !== undefined && { metadata: body.metadata as any }),
      },
      include: { provider: true },
    });

    res.json({ mapping });
  } catch (err) {
    next(err);
  }
});

// DELETE /ota/mappings/:id — deactivate (soft delete)
router.delete('/:id', async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const db = getDb();

    const existing = await db.oTAMapping.findUnique({ where: { id: req.params['id'] } });
    if (!existing) {
      res.status(404).json({ error: 'Mapping not found' });
      return;
    }

    const mapping = await db.oTAMapping.update({
      where: { id: req.params['id'] },
      data: { isActive: false },
    });

    res.json({ message: 'Mapping deactivated', mapping });
  } catch (err) {
    next(err);
  }
});

export default router;
