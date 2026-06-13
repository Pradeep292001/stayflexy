import { Router, Request, Response, NextFunction } from 'express';
import { z } from 'zod';
import { Prisma } from '@prisma/client';
import { getDb } from '../db';
import { getEventPublisher } from '../events';
import { loadConfig } from '../config';

const router = Router();

// ─── Validation schemas ───────────────────────────────────────────────────────

const AvailabilitySearchSchema = z.object({
  hotelId: z.string().min(1),
  checkIn: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  checkOut: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  adultCount: z.number().int().positive(),
  childCount: z.number().int().min(0).optional().default(0),
});

const CreateBookingSchema = z.object({
  hotelId: z.string().min(1),
  roomId: z.string().min(1),
  roomTypeId: z.string().min(1),
  checkInDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  checkOutDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  adultCount: z.number().int().positive(),
  childCount: z.number().int().min(0).default(0),
  guestInfo: z.object({
    firstName: z.string().min(1).max(100),
    lastName: z.string().min(1).max(100),
    email: z.string().email().optional(),
    phone: z.string().max(20).optional(),
    nationality: z.string().max(2).optional(),
  }),
  specialRequests: z.string().optional(),
  source: z
    .enum(['DIRECT', 'OTA', 'WALK_IN', 'PHONE', 'EMAIL', 'AGENT', 'ONLINE'])
    .optional()
    .default('DIRECT'),
});

const UpdateBookingSchema = z.object({
  specialRequests: z.string().optional(),
  internalNotes: z.string().optional(),
});

const CancelBookingSchema = z.object({
  cancellationReason: z.enum([
    'GUEST_REQUEST',
    'NO_SHOW',
    'HOTEL_REQUEST',
    'FORCE_MAJEURE',
    'DUPLICATE_BOOKING',
    'OTHER',
  ]),
  cancellationNote: z.string().max(1000).optional(),
});

const ListBookingsQuerySchema = z.object({
  hotelId: z.string().optional(),
  status: z
    .enum(['PENDING', 'CONFIRMED', 'CHECKED_IN', 'CHECKED_OUT', 'CANCELLED', 'NO_SHOW'])
    .optional(),
  source: z
    .enum(['DIRECT', 'OTA', 'WALK_IN', 'PHONE', 'EMAIL', 'AGENT', 'ONLINE'])
    .optional(),
  startDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  endDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  page: z.coerce.number().int().positive().default(1),
  limit: z.coerce.number().int().positive().max(100).default(20),
});

// ─── Helpers ──────────────────────────────────────────────────────────────────

function generateBookingNumber(): string {
  return (
    'BK' +
    Date.now().toString(36).toUpperCase() +
    Math.random().toString(36).slice(2, 6).toUpperCase()
  );
}

function serializeBooking(
  booking: Prisma.BookingGetPayload<{
    include: {
      rooms: true;
      guests: true;
      audit: true;
    };
  }>,
) {
  return {
    id: booking.id,
    organizationId: booking.organizationId,
    hotelId: booking.hotelId,
    bookingNumber: booking.bookingNumber,
    status: booking.status,
    source: booking.source,
    primaryGuestId: booking.primaryGuestId,
    totalAmount: booking.totalAmount.toNumber(),
    taxAmount: booking.taxAmount.toNumber(),
    discountAmount: booking.discountAmount.toNumber(),
    finalAmount: booking.finalAmount.toNumber(),
    currency: booking.currency,
    specialRequests: booking.specialRequests,
    internalNotes: booking.internalNotes,
    bookedById: booking.bookedById,
    checkedInAt: booking.checkedInAt,
    checkedInById: booking.checkedInById,
    checkedOutAt: booking.checkedOutAt,
    checkedOutById: booking.checkedOutById,
    cancelledAt: booking.cancelledAt,
    cancelledById: booking.cancelledById,
    cancellationReason: booking.cancellationReason,
    cancellationNote: booking.cancellationNote,
    createdAt: booking.createdAt,
    updatedAt: booking.updatedAt,
    rooms: booking.rooms.map((r) => ({
      id: r.id,
      roomId: r.roomId,
      roomTypeId: r.roomTypeId,
      hotelId: r.hotelId,
      checkInDate: r.checkInDate.toISOString().slice(0, 10),
      checkOutDate: r.checkOutDate.toISOString().slice(0, 10),
      nightCount: r.nightCount,
      adultCount: r.adultCount,
      childCount: r.childCount,
      roomRate: r.roomRate.toNumber(),
      totalRoomAmount: r.totalRoomAmount.toNumber(),
      status: r.status,
    })),
    guests: booking.guests,
    audit: booking.audit,
  };
}

// ─── POST /bookings/availability/search ──────────────────────────────────────

router.post('/availability/search', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const body = AvailabilitySearchSchema.parse(req.body);
    const db = getDb();

    const checkIn = new Date(body.checkIn + 'T00:00:00.000Z');
    const checkOut = new Date(body.checkOut + 'T00:00:00.000Z');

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

    const rooms = await db.room.findMany({
      where: {
        hotelId: body.hotelId,
        operationalStatus: 'AVAILABLE',
        deletedAt: null,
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

    const totalRequired = body.adultCount + body.childCount;

    const availableRooms = rooms
      .filter((room) => {
        const maxOcc = room.roomType?.maxOccupancy ?? 0;
        return maxOcc >= totalRequired;
      })
      .map((room) => ({
        roomId: room.id,
        roomNumber: room.roomNumber,
        floor: room.floor,
        roomTypeId: room.roomTypeId,
        roomType: room.roomType
          ? {
              id: room.roomType.id,
              name: room.roomType.name,
              basePrice: room.roomType.basePrice.toNumber(),
              maxOccupancy: room.roomType.maxOccupancy,
              bedType: room.roomType.bedType,
            }
          : null,
        nightCount,
        estimatedTotal: room.roomType
          ? room.roomType.basePrice.toNumber() * nightCount
          : 0,
      }));

    res.status(200).json({
      success: true,
      data: {
        checkIn: body.checkIn,
        checkOut: body.checkOut,
        nightCount,
        adultCount: body.adultCount,
        childCount: body.childCount,
        available: availableRooms,
        totalAvailable: availableRooms.length,
      },
      correlationId: req.correlationId,
    });
  } catch (err) {
    next(err);
  }
});

// ─── POST /bookings ────────────────────────────────────────────────────────────

router.post('/', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const body = CreateBookingSchema.parse(req.body);
    const db = getDb();
    const config = loadConfig();
    const publisher = getEventPublisher(config.redisUrl);

    if (!req.userId) {
      res.status(401).json({
        success: false,
        error: {
          code: 'UNAUTHORIZED',
          message: 'x-user-id header is required',
          statusCode: 401,
        },
        correlationId: req.correlationId,
      });
      return;
    }

    const checkIn = new Date(body.checkInDate + 'T00:00:00.000Z');
    const checkOut = new Date(body.checkOutDate + 'T00:00:00.000Z');

    if (checkOut <= checkIn) {
      res.status(400).json({
        success: false,
        error: {
          code: 'BAD_REQUEST',
          message: 'checkOutDate must be after checkInDate',
          statusCode: 400,
        },
        correlationId: req.correlationId,
      });
      return;
    }

    const nightCount = Math.ceil(
      (checkOut.getTime() - checkIn.getTime()) / (1000 * 60 * 60 * 24),
    );

    const roomType = await db.roomType.findUnique({ where: { id: body.roomTypeId } });
    if (!roomType) {
      res.status(404).json({
        success: false,
        error: { code: 'NOT_FOUND', message: 'Room type not found', statusCode: 404 },
        correlationId: req.correlationId,
      });
      return;
    }

    const roomRate = roomType.basePrice;
    const roomRateNum = roomRate.toNumber();
    const totalAmountNum = roomRateNum * nightCount;
    const taxAmountNum = Math.round(totalAmountNum * 0.1 * 100) / 100;
    const finalAmountNum = Math.round((totalAmountNum + taxAmountNum) * 100) / 100;
    const bookingNumber = generateBookingNumber();

    const result = await db.$transaction(async (tx) => {
      // 1. Create booking
      const booking = await tx.booking.create({
        data: {
          organizationId: req.organizationId,
          hotelId: body.hotelId,
          bookingNumber,
          status: 'CONFIRMED',
          source: body.source,
          totalAmount: new Prisma.Decimal(totalAmountNum),
          taxAmount: new Prisma.Decimal(taxAmountNum),
          discountAmount: new Prisma.Decimal(0),
          finalAmount: new Prisma.Decimal(finalAmountNum),
          currency: 'USD',
          specialRequests: body.specialRequests ?? null,
          internalNotes: null,
          bookedById: req.userId,
        },
      });

      // 2. Create booking room
      await tx.bookingRoom.create({
        data: {
          bookingId: booking.id,
          roomId: body.roomId,
          roomTypeId: body.roomTypeId,
          hotelId: body.hotelId,
          checkInDate: checkIn,
          checkOutDate: checkOut,
          nightCount,
          adultCount: body.adultCount,
          childCount: body.childCount,
          roomRate: new Prisma.Decimal(roomRateNum),
          totalRoomAmount: new Prisma.Decimal(totalAmountNum),
          status: 'RESERVED',
        },
      });

      // 3. Create primary guest
      const guest = await tx.bookingGuest.create({
        data: {
          bookingId: booking.id,
          isPrimary: true,
          firstName: body.guestInfo.firstName,
          lastName: body.guestInfo.lastName,
          email: body.guestInfo.email ?? null,
          phone: body.guestInfo.phone ?? null,
          nationality: body.guestInfo.nationality ?? null,
        },
      });

      // 4. Create audit entry
      await tx.bookingAudit.create({
        data: {
          bookingId: booking.id,
          eventType: 'CREATED',
          eventDescription: 'Booking created',
          performedById: req.userId,
          metadata: { bookingNumber, source: body.source },
        },
      });

      // 5. Set primaryGuestId
      const updatedBooking = await tx.booking.update({
        where: { id: booking.id },
        data: { primaryGuestId: guest.id },
      });

      return { booking: updatedBooking, guestId: guest.id };
    });

    const fullBooking = await db.booking.findUniqueOrThrow({
      where: { id: result.booking.id },
      include: { rooms: true, guests: true, audit: true },
    });

    res.status(201).json({
      success: true,
      data: serializeBooking(fullBooking),
      correlationId: req.correlationId,
    });

    void (async () => {
      await publisher.publishBookingCreated({
        bookingId: result.booking.id,
        bookingNumber,
        hotelId: body.hotelId,
        organizationId: req.organizationId,
        correlationId: req.correlationId,
      });
      await publisher.publishInventoryReserved({
        hotelId: body.hotelId,
        roomTypeId: body.roomTypeId,
        inventoryDate: body.checkInDate,
        quantity: nightCount,
        bookingId: result.booking.id,
        correlationId: req.correlationId,
      });
    })();
  } catch (err) {
    next(err);
  }
});

// ─── GET /bookings ─────────────────────────────────────────────────────────────

router.get('/', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const query = ListBookingsQuerySchema.parse(req.query);
    const db = getDb();

    const where: Prisma.BookingWhereInput = {
      organizationId: req.organizationId,
      deletedAt: null,
      ...(query.hotelId !== undefined ? { hotelId: query.hotelId } : {}),
      ...(query.status !== undefined ? { status: query.status } : {}),
      ...(query.source !== undefined ? { source: query.source } : {}),
      ...(query.startDate !== undefined && query.endDate !== undefined
        ? {
            createdAt: {
              gte: new Date(query.startDate),
              lte: new Date(query.endDate),
            },
          }
        : {}),
    };

    const [total, bookings] = await Promise.all([
      db.booking.count({ where }),
      db.booking.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip: (query.page - 1) * query.limit,
        take: query.limit,
        include: {
          guests: { where: { isPrimary: true } },
        },
      }),
    ]);

    const data = bookings.map((b) => ({
      id: b.id,
      bookingNumber: b.bookingNumber,
      status: b.status,
      source: b.source,
      hotelId: b.hotelId,
      totalAmount: b.totalAmount.toNumber(),
      taxAmount: b.taxAmount.toNumber(),
      discountAmount: b.discountAmount.toNumber(),
      finalAmount: b.finalAmount.toNumber(),
      currency: b.currency,
      createdAt: b.createdAt,
      updatedAt: b.updatedAt,
      primaryGuest: b.guests[0] ?? null,
    }));

    res.status(200).json({
      success: true,
      data: {
        bookings: data,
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

// ─── GET /bookings/:id ─────────────────────────────────────────────────────────

router.get('/:id', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { id } = req.params as { id: string };
    const db = getDb();

    const booking = await db.booking.findUnique({
      where: { id },
      include: {
        rooms: true,
        guests: true,
        audit: { orderBy: { createdAt: 'desc' } },
      },
    });

    if (!booking) {
      res.status(404).json({
        success: false,
        error: { code: 'NOT_FOUND', message: 'Booking not found', statusCode: 404 },
        correlationId: req.correlationId,
      });
      return;
    }

    if (booking.organizationId !== req.organizationId) {
      res.status(403).json({
        success: false,
        error: { code: 'FORBIDDEN', message: 'Access denied', statusCode: 403 },
        correlationId: req.correlationId,
      });
      return;
    }

    res.status(200).json({
      success: true,
      data: serializeBooking(booking),
      correlationId: req.correlationId,
    });
  } catch (err) {
    next(err);
  }
});

// ─── PUT /bookings/:id ─────────────────────────────────────────────────────────

router.put('/:id', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { id } = req.params as { id: string };
    const body = UpdateBookingSchema.parse(req.body);
    const db = getDb();

    if (!req.userId) {
      res.status(401).json({
        success: false,
        error: {
          code: 'UNAUTHORIZED',
          message: 'x-user-id header is required',
          statusCode: 401,
        },
        correlationId: req.correlationId,
      });
      return;
    }

    const existing = await db.booking.findUnique({ where: { id } });
    if (!existing) {
      res.status(404).json({
        success: false,
        error: { code: 'NOT_FOUND', message: 'Booking not found', statusCode: 404 },
        correlationId: req.correlationId,
      });
      return;
    }

    if (existing.organizationId !== req.organizationId) {
      res.status(403).json({
        success: false,
        error: { code: 'FORBIDDEN', message: 'Access denied', statusCode: 403 },
        correlationId: req.correlationId,
      });
      return;
    }

    await db.$transaction(async (tx) => {
      await tx.booking.update({
        where: { id },
        data: {
          ...(body.specialRequests !== undefined
            ? { specialRequests: body.specialRequests }
            : {}),
          ...(body.internalNotes !== undefined ? { internalNotes: body.internalNotes } : {}),
        },
      });

      await tx.bookingAudit.create({
        data: {
          bookingId: id,
          eventType: 'MODIFIED',
          eventDescription: 'Booking details updated',
          performedById: req.userId,
          metadata: { changes: body },
        },
      });
    });

    const fullBooking = await db.booking.findUniqueOrThrow({
      where: { id },
      include: { rooms: true, guests: true, audit: { orderBy: { createdAt: 'desc' } } },
    });

    res.status(200).json({
      success: true,
      data: serializeBooking(fullBooking),
      correlationId: req.correlationId,
    });
  } catch (err) {
    next(err);
  }
});

// ─── POST /bookings/:id/cancel ─────────────────────────────────────────────────

router.post('/:id/cancel', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { id } = req.params as { id: string };
    const body = CancelBookingSchema.parse(req.body);
    const db = getDb();
    const config = loadConfig();
    const publisher = getEventPublisher(config.redisUrl);

    if (!req.userId) {
      res.status(401).json({
        success: false,
        error: {
          code: 'UNAUTHORIZED',
          message: 'x-user-id header is required',
          statusCode: 401,
        },
        correlationId: req.correlationId,
      });
      return;
    }

    const existing = await db.booking.findUnique({
      where: { id },
      include: { rooms: true },
    });

    if (!existing) {
      res.status(404).json({
        success: false,
        error: { code: 'NOT_FOUND', message: 'Booking not found', statusCode: 404 },
        correlationId: req.correlationId,
      });
      return;
    }

    if (existing.organizationId !== req.organizationId) {
      res.status(403).json({
        success: false,
        error: { code: 'FORBIDDEN', message: 'Access denied', statusCode: 403 },
        correlationId: req.correlationId,
      });
      return;
    }

    if (existing.status !== 'PENDING' && existing.status !== 'CONFIRMED') {
      res.status(409).json({
        success: false,
        error: {
          code: 'INVALID_STATUS',
          message: `Cannot cancel booking in status: ${existing.status}`,
          statusCode: 409,
        },
        correlationId: req.correlationId,
      });
      return;
    }

    const now = new Date();

    await db.$transaction(async (tx) => {
      // 1. Update booking
      await tx.booking.update({
        where: { id },
        data: {
          status: 'CANCELLED',
          cancelledAt: now,
          cancelledById: req.userId,
          cancellationReason: body.cancellationReason,
          cancellationNote: body.cancellationNote ?? null,
        },
      });

      // 2. Cancel booking rooms
      await tx.bookingRoom.updateMany({
        where: { bookingId: id },
        data: { status: 'CANCELLED' },
      });

      // 3. Create audit
      await tx.bookingAudit.create({
        data: {
          bookingId: id,
          eventType: 'CANCELLED',
          eventDescription: `Booking cancelled: ${body.cancellationReason}`,
          performedById: req.userId,
          metadata: {
            cancellationReason: body.cancellationReason,
            cancellationNote: body.cancellationNote ?? null,
          },
        },
      });
    });

    const fullBooking = await db.booking.findUniqueOrThrow({
      where: { id },
      include: { rooms: true, guests: true, audit: { orderBy: { createdAt: 'desc' } } },
    });

    res.status(200).json({
      success: true,
      data: serializeBooking(fullBooking),
      correlationId: req.correlationId,
    });

    void (async () => {
      await publisher.publishBookingCancelled({
        bookingId: id,
        bookingNumber: existing.bookingNumber,
        hotelId: existing.hotelId,
        organizationId: existing.organizationId,
        cancellationReason: body.cancellationReason,
        correlationId: req.correlationId,
      });
      for (const br of existing.rooms) {
        await publisher.publishInventoryReleased({
          hotelId: existing.hotelId,
          roomTypeId: br.roomTypeId,
          inventoryDate: br.checkInDate.toISOString().slice(0, 10),
          quantity: br.nightCount,
          bookingId: id,
          correlationId: req.correlationId,
        });
      }
    })();
  } catch (err) {
    next(err);
  }
});

// ─── POST /bookings/:id/check-in ───────────────────────────────────────────────

router.post('/:id/check-in', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { id } = req.params as { id: string };
    const db = getDb();
    const config = loadConfig();
    const publisher = getEventPublisher(config.redisUrl);

    if (!req.userId) {
      res.status(401).json({
        success: false,
        error: {
          code: 'UNAUTHORIZED',
          message: 'x-user-id header is required',
          statusCode: 401,
        },
        correlationId: req.correlationId,
      });
      return;
    }

    const existing = await db.booking.findUnique({
      where: { id },
      include: { rooms: true },
    });

    if (!existing) {
      res.status(404).json({
        success: false,
        error: { code: 'NOT_FOUND', message: 'Booking not found', statusCode: 404 },
        correlationId: req.correlationId,
      });
      return;
    }

    if (existing.organizationId !== req.organizationId) {
      res.status(403).json({
        success: false,
        error: { code: 'FORBIDDEN', message: 'Access denied', statusCode: 403 },
        correlationId: req.correlationId,
      });
      return;
    }

    if (existing.status !== 'CONFIRMED') {
      res.status(409).json({
        success: false,
        error: {
          code: 'INVALID_STATUS',
          message: `Cannot check-in booking in status: ${existing.status}`,
          statusCode: 409,
        },
        correlationId: req.correlationId,
      });
      return;
    }

    const now = new Date();

    await db.$transaction(async (tx) => {
      // 1. Update booking
      await tx.booking.update({
        where: { id },
        data: {
          status: 'CHECKED_IN',
          checkedInAt: now,
          checkedInById: req.userId,
        },
      });

      // 2. Update booking rooms
      await tx.bookingRoom.updateMany({
        where: { bookingId: id },
        data: { status: 'OCCUPIED' },
      });

      // 3. Update physical rooms
      for (const br of existing.rooms) {
        await tx.room.update({
          where: { id: br.roomId },
          data: {
            operationalStatus: 'AVAILABLE', // stays operational but occupancy changes
            occupancyStatus: 'OCCUPIED',
            housekeepingStatus: 'DIRTY',
          },
        });
      }

      // 4. Create audit
      await tx.bookingAudit.create({
        data: {
          bookingId: id,
          eventType: 'CHECKED_IN',
          eventDescription: 'Guest checked in',
          performedById: req.userId,
          metadata: { checkedInRoomIds: existing.rooms.map((r) => r.roomId) },
        },
      });
    });

    const fullBooking = await db.booking.findUniqueOrThrow({
      where: { id },
      include: { rooms: true, guests: true, audit: { orderBy: { createdAt: 'desc' } } },
    });

    res.status(200).json({
      success: true,
      data: serializeBooking(fullBooking),
      correlationId: req.correlationId,
    });

    void publisher.publishBookingCheckedIn({
      bookingId: id,
      bookingNumber: existing.bookingNumber,
      hotelId: existing.hotelId,
      organizationId: existing.organizationId,
      correlationId: req.correlationId,
    });
  } catch (err) {
    next(err);
  }
});

// ─── POST /bookings/:id/check-out ──────────────────────────────────────────────

router.post('/:id/check-out', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { id } = req.params as { id: string };
    const db = getDb();
    const config = loadConfig();
    const publisher = getEventPublisher(config.redisUrl);

    if (!req.userId) {
      res.status(401).json({
        success: false,
        error: {
          code: 'UNAUTHORIZED',
          message: 'x-user-id header is required',
          statusCode: 401,
        },
        correlationId: req.correlationId,
      });
      return;
    }

    const existing = await db.booking.findUnique({
      where: { id },
      include: { rooms: true },
    });

    if (!existing) {
      res.status(404).json({
        success: false,
        error: { code: 'NOT_FOUND', message: 'Booking not found', statusCode: 404 },
        correlationId: req.correlationId,
      });
      return;
    }

    if (existing.organizationId !== req.organizationId) {
      res.status(403).json({
        success: false,
        error: { code: 'FORBIDDEN', message: 'Access denied', statusCode: 403 },
        correlationId: req.correlationId,
      });
      return;
    }

    if (existing.status !== 'CHECKED_IN') {
      res.status(409).json({
        success: false,
        error: {
          code: 'INVALID_STATUS',
          message: `Cannot check-out booking in status: ${existing.status}`,
          statusCode: 409,
        },
        correlationId: req.correlationId,
      });
      return;
    }

    const now = new Date();

    await db.$transaction(async (tx) => {
      // 1. Update booking
      await tx.booking.update({
        where: { id },
        data: {
          status: 'CHECKED_OUT',
          checkedOutAt: now,
          checkedOutById: req.userId,
        },
      });

      // 2. Update booking rooms
      await tx.bookingRoom.updateMany({
        where: { bookingId: id },
        data: { status: 'VACATED' },
      });

      // 3. Update physical rooms
      for (const br of existing.rooms) {
        await tx.room.update({
          where: { id: br.roomId },
          data: {
            operationalStatus: 'AVAILABLE',
            occupancyStatus: 'VACANT',
            housekeepingStatus: 'DIRTY',
          },
        });
      }

      // 4. Create audit
      await tx.bookingAudit.create({
        data: {
          bookingId: id,
          eventType: 'CHECKED_OUT',
          eventDescription: 'Guest checked out',
          performedById: req.userId,
          metadata: { checkedOutRoomIds: existing.rooms.map((r) => r.roomId) },
        },
      });
    });

    const fullBooking = await db.booking.findUniqueOrThrow({
      where: { id },
      include: { rooms: true, guests: true, audit: { orderBy: { createdAt: 'desc' } } },
    });

    res.status(200).json({
      success: true,
      data: serializeBooking(fullBooking),
      correlationId: req.correlationId,
    });

    void (async () => {
      await publisher.publishBookingCheckedOut({
        bookingId: id,
        bookingNumber: existing.bookingNumber,
        hotelId: existing.hotelId,
        organizationId: existing.organizationId,
        correlationId: req.correlationId,
      });
      for (const br of existing.rooms) {
        await publisher.publishInventoryReleased({
          hotelId: existing.hotelId,
          roomTypeId: br.roomTypeId,
          inventoryDate: br.checkInDate.toISOString().slice(0, 10),
          quantity: br.nightCount,
          bookingId: id,
          correlationId: req.correlationId,
        });
      }
    })();
  } catch (err) {
    next(err);
  }
});

export { router as bookingsRouter };
