import { Router, Request, Response, NextFunction } from 'express';
import { getDb } from '../db';

const router = Router();

// GET /ota/reservations
router.get('/', async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const hotelId = req.query['hotelId'] as string | undefined;
    const providerId = req.query['providerId'] as string | undefined;
    const syncStatus = req.query['syncStatus'] as string | undefined;
    const page = parseInt(req.query['page'] as string ?? '1', 10);
    const limit = Math.min(parseInt(req.query['limit'] as string ?? '20', 10), 100);
    const skip = (page - 1) * limit;

    if (!hotelId) {
      res.status(400).json({ error: 'hotelId query parameter is required' });
      return;
    }

    const db = getDb();

    const where = {
      hotelId,
      ...(providerId ? { providerId } : {}),
      ...(syncStatus ? { syncStatus: syncStatus as 'PENDING' | 'IMPORTED' | 'FAILED' | 'DUPLICATE' | 'REJECTED' } : {}),
    };

    const [reservations, total] = await Promise.all([
      db.oTAReservation.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip,
        take: limit,
        include: {
          provider: { select: { providerName: true, providerCode: true } },
        },
      }),
      db.oTAReservation.count({ where }),
    ]);

    res.json({
      reservations,
      pagination: { page, limit, total, totalPages: Math.ceil(total / limit) },
    });
  } catch (err) {
    next(err);
  }
});

// POST /ota/reservations/import/:id
router.post('/import/:id', async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const db = getDb();
    const reservation = await db.oTAReservation.findUnique({
      where: { id: req.params['id'] },
    });

    if (!reservation) {
      res.status(404).json({ error: 'OTA reservation not found' });
      return;
    }

    if (reservation.syncStatus === 'IMPORTED') {
      res.status(409).json({ error: 'Reservation already imported', reservation });
      return;
    }

    const updated = await db.oTAReservation.update({
      where: { id: req.params['id'] },
      data: {
        syncStatus: 'IMPORTED',
        importedAt: new Date(),
      },
    });

    res.json({
      message: 'Reservation marked for import. Booking creation handled by booking-service via event.',
      reservation: updated,
    });
  } catch (err) {
    next(err);
  }
});

export default router;
