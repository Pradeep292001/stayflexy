import { Router, Request, Response, NextFunction } from 'express';
import { z } from 'zod';
import { getDb } from '../db';
import { getEventPublisher } from '../events';
import { loadConfig } from '../config';

const router = Router();

// ─── Validation schemas ───────────────────────────────────────────────────────

const GetInventoryQuerySchema = z.object({
  hotelId: z.string().min(1),
  startDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'startDate must be YYYY-MM-DD'),
  endDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'endDate must be YYYY-MM-DD'),
  roomTypeId: z.string().optional(),
  page: z.coerce.number().int().positive().default(1),
  limit: z.coerce.number().int().positive().max(100).default(50),
});

const AvailabilityQuerySchema = z.object({
  hotelId: z.string().min(1),
  checkIn: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'checkIn must be YYYY-MM-DD'),
  checkOut: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'checkOut must be YYYY-MM-DD'),
  roomTypeId: z.string().optional(),
  adults: z.coerce.number().int().positive().default(1),
  children: z.coerce.number().int().min(0).default(0),
});

const BlockInventoryBodySchema = z.object({
  hotelId: z.string().min(1),
  roomTypeId: z.string().min(1),
  startDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'startDate must be YYYY-MM-DD'),
  endDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'endDate must be YYYY-MM-DD'),
  reason: z.enum([
    'MAINTENANCE',
    'OTA_BLOCK',
    'MANUAL_BLOCK',
    'HOTEL_USE',
    'RENOVATION',
    'VIP_HOLD',
    'CONTINGENCY',
  ]),
  quantity: z.number().int().positive().default(1),
  notes: z.string().optional(),
});

const UnblockInventoryBodySchema = z.object({
  hotelId: z.string().min(1),
  roomTypeId: z.string().min(1),
  startDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'startDate must be YYYY-MM-DD'),
  endDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'endDate must be YYYY-MM-DD'),
  quantity: z.number().int().positive().default(1),
});

// ─── Helpers ──────────────────────────────────────────────────────────────────

function dateRange(startDate: string, endDate: string): Date[] {
  const dates: Date[] = [];
  const current = new Date(startDate + 'T00:00:00.000Z');
  const end = new Date(endDate + 'T00:00:00.000Z');
  while (current <= end) {
    dates.push(new Date(current));
    current.setUTCDate(current.getUTCDate() + 1);
  }
  return dates;
}

// ─── GET /inventory ────────────────────────────────────────────────────────────

router.get('/', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const query = GetInventoryQuerySchema.parse(req.query);
    const db = getDb();

    const startDate = new Date(query.startDate + 'T00:00:00.000Z');
    const endDate = new Date(query.endDate + 'T00:00:00.000Z');

    const where = {
      hotelId: query.hotelId,
      inventoryDate: { gte: startDate, lte: endDate },
      ...(query.roomTypeId !== undefined ? { roomTypeId: query.roomTypeId } : {}),
    };

    const [total, records] = await Promise.all([
      db.inventory.count({ where }),
      db.inventory.findMany({
        where,
        orderBy: { inventoryDate: 'asc' },
        skip: (query.page - 1) * query.limit,
        take: query.limit,
        include: {
          roomType: {
            select: {
              id: true,
              name: true,
              basePrice: true,
            },
          },
        },
      }),
    ]);

    const data = records.map((r) => ({
      id: r.id,
      hotelId: r.hotelId,
      organizationId: r.organizationId,
      roomTypeId: r.roomTypeId,
      inventoryDate: r.inventoryDate.toISOString().slice(0, 10),
      totalInventory: r.totalInventory,
      reservedInventory: r.reservedInventory,
      blockedInventory: r.blockedInventory,
      availableInventory: r.totalInventory - r.reservedInventory - r.blockedInventory,
      createdAt: r.createdAt,
      updatedAt: r.updatedAt,
      roomType: r.roomType
        ? {
            id: r.roomType.id,
            name: r.roomType.name,
            basePrice: r.roomType.basePrice.toNumber(),
          }
        : null,
    }));

    res.status(200).json({
      success: true,
      data: {
        records: data,
        pagination: {
          page: query.page,
          limit: query.limit,
          total,
          totalPages: Math.ceil(total / query.limit),
        },
      },
      correlationId: req.correlationId,
    });
  } catch (err) {
    next(err);
  }
});

// ─── GET /inventory/availability ──────────────────────────────────────────────

router.get('/availability', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const query = AvailabilityQuerySchema.parse(req.query);
    const db = getDb();

    const checkIn = new Date(query.checkIn + 'T00:00:00.000Z');
    const checkOut = new Date(query.checkOut + 'T00:00:00.000Z');

    if (checkOut <= checkIn) {
      res.status(400).json({
        success: false,
        error: {
          code: 'BAD_REQUEST',
          message: 'checkOut must be after checkIn',
          statusCode: 400,
        },
        correlationId: req.correlationId,
      });
      return;
    }

    const nightCount = Math.ceil(
      (checkOut.getTime() - checkIn.getTime()) / (1000 * 60 * 60 * 24),
    );

    // Find available rooms: operationalStatus AVAILABLE, not in active BookingRoom for the range
    const availableRooms = await db.room.findMany({
      where: {
        hotelId: query.hotelId,
        operationalStatus: 'AVAILABLE',
        deletedAt: null,
        ...(query.roomTypeId !== undefined ? { roomTypeId: query.roomTypeId } : {}),
        bookingRooms: {
          none: {
            status: { notIn: ['CANCELLED'] },
            AND: [
              { checkInDate: { lt: checkOut } },
              { checkOutDate: { gt: checkIn } },
            ],
          },
        },
      },
      include: {
        roomType: {
          select: {
            id: true,
            name: true,
            basePrice: true,
            maxOccupancy: true,
            bedType: true,
          },
        },
      },
    });

    const totalRequired = query.adults + query.children;

    const filtered = availableRooms
      .filter((room) => {
        const maxOcc = room.roomType?.maxOccupancy ?? 0;
        return maxOcc >= totalRequired;
      })
      .map((room) => ({
        roomId: room.id,
        roomNumber: room.roomNumber,
        floor: room.floor,
        view: room.view,
        roomTypeId: room.roomTypeId,
        roomType: room.roomType
          ? {
              id: room.roomType.id,
              name: room.roomType.name,
              basePrice: room.roomType.basePrice.toNumber(),
              maxOccupancy: room.roomType.maxOccupancy,
              bedType: room.roomType.bedType,
              estimatedTotal: room.roomType.basePrice.toNumber() * nightCount,
            }
          : null,
      }));

    res.status(200).json({
      success: true,
      data: {
        checkIn: query.checkIn,
        checkOut: query.checkOut,
        nightCount,
        adults: query.adults,
        children: query.children,
        available: filtered,
        totalAvailable: filtered.length,
      },
      correlationId: req.correlationId,
    });
  } catch (err) {
    next(err);
  }
});

// ─── POST /inventory/block ────────────────────────────────────────────────────

router.post('/block', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const body = BlockInventoryBodySchema.parse(req.body);
    const db = getDb();
    const config = loadConfig();
    const publisher = getEventPublisher(config.redisUrl);

    if (!req.userId) {
      res.status(401).json({
        success: false,
        error: { code: 'UNAUTHORIZED', message: 'x-user-id header is required', statusCode: 401 },
        correlationId: req.correlationId,
      });
      return;
    }

    const dates = dateRange(body.startDate, body.endDate);
    if (dates.length === 0) {
      res.status(400).json({
        success: false,
        error: {
          code: 'BAD_REQUEST',
          message: 'endDate must be on or after startDate',
          statusCode: 400,
        },
        correlationId: req.correlationId,
      });
      return;
    }

    const blockedDates: string[] = [];
    let affectedRooms = 0;

    await db.$transaction(async (tx) => {
      for (const date of dates) {
        const inventory = await tx.inventory.upsert({
          where: {
            roomTypeId_inventoryDate: {
              roomTypeId: body.roomTypeId,
              inventoryDate: date,
            },
          },
          create: {
            hotelId: body.hotelId,
            organizationId: req.organizationId,
            roomTypeId: body.roomTypeId,
            inventoryDate: date,
            totalInventory: body.quantity,
            reservedInventory: 0,
            blockedInventory: body.quantity,
          },
          update: {
            blockedInventory: { increment: body.quantity },
          },
        });

        await tx.inventoryBlock.create({
          data: {
            inventoryId: inventory.id,
            hotelId: body.hotelId,
            reason: body.reason,
            blockedById: req.userId,
            quantity: body.quantity,
            notes: body.notes ?? null,
            isActive: true,
          },
        });

        blockedDates.push(date.toISOString().slice(0, 10));
      }

      // Update matching rooms to BLOCKED
      const result = await tx.room.updateMany({
        where: {
          hotelId: body.hotelId,
          roomTypeId: body.roomTypeId,
          operationalStatus: 'AVAILABLE',
          deletedAt: null,
        },
        data: { operationalStatus: 'BLOCKED' },
      });
      affectedRooms = result.count;
    });

    res.status(200).json({
      success: true,
      data: {
        hotelId: body.hotelId,
        roomTypeId: body.roomTypeId,
        reason: body.reason,
        blockedDates,
        affectedRooms,
      },
      correlationId: req.correlationId,
    });

    void (async () => {
      for (const dateStr of blockedDates) {
        await publisher.publishInventoryReleased({
          hotelId: body.hotelId,
          roomTypeId: body.roomTypeId,
          inventoryDate: dateStr,
          quantity: body.quantity,
          reason: `BLOCKED: ${body.reason}`,
          correlationId: req.correlationId,
        });
      }
    })();
  } catch (err) {
    next(err);
  }
});

// ─── POST /inventory/unblock ──────────────────────────────────────────────────

router.post('/unblock', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const body = UnblockInventoryBodySchema.parse(req.body);
    const db = getDb();

    const dates = dateRange(body.startDate, body.endDate);
    if (dates.length === 0) {
      res.status(400).json({
        success: false,
        error: {
          code: 'BAD_REQUEST',
          message: 'endDate must be on or after startDate',
          statusCode: 400,
        },
        correlationId: req.correlationId,
      });
      return;
    }

    const unblockedDates: string[] = [];
    let affectedRooms = 0;

    await db.$transaction(async (tx) => {
      for (const date of dates) {
        const inventory = await tx.inventory.findUnique({
          where: {
            roomTypeId_inventoryDate: {
              roomTypeId: body.roomTypeId,
              inventoryDate: date,
            },
          },
        });

        if (!inventory) continue;

        const newBlocked = Math.max(0, inventory.blockedInventory - body.quantity);

        await tx.inventory.update({
          where: { id: inventory.id },
          data: { blockedInventory: newBlocked },
        });

        const activeBlocks = await tx.inventoryBlock.findMany({
          where: { inventoryId: inventory.id, isActive: true },
          orderBy: { createdAt: 'desc' },
          take: body.quantity,
        });

        for (const block of activeBlocks) {
          await tx.inventoryBlock.update({
            where: { id: block.id },
            data: { isActive: false },
          });
        }

        unblockedDates.push(date.toISOString().slice(0, 10));
      }

      // Restore rooms to AVAILABLE
      const result = await tx.room.updateMany({
        where: {
          hotelId: body.hotelId,
          roomTypeId: body.roomTypeId,
          operationalStatus: 'BLOCKED',
          deletedAt: null,
        },
        data: { operationalStatus: 'AVAILABLE' },
      });
      affectedRooms = result.count;
    });

    res.status(200).json({
      success: true,
      data: {
        hotelId: body.hotelId,
        roomTypeId: body.roomTypeId,
        unblockedDates,
        affectedRooms,
      },
      correlationId: req.correlationId,
    });
  } catch (err) {
    next(err);
  }
});

export { router as inventoryRouter };
