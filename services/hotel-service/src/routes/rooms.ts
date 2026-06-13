import { Router, Request, Response, NextFunction } from 'express';
import { z } from 'zod';
import { getDb } from '../db';
import { HotelEventPublisher } from '../events';
import { createHttpError } from '../middleware';
import type { Prisma } from '@prisma/client';

// ─── Validation schemas ───────────────────────────────────────────────────────

const createRoomSchema = z.object({
  hotelId: z.string().uuid(),
  roomTypeId: z.string().uuid(),
  roomNumber: z.string().min(1).max(20),
  floor: z.number().int().min(0).default(1),
  description: z.string().max(500).optional().nullable(),
  view: z.string().max(100).optional().nullable(),
  notes: z.string().max(1000).optional().nullable(),
});

const updateRoomSchema = z.object({
  roomTypeId: z.string().uuid().optional(),
  roomNumber: z.string().min(1).max(20).optional(),
  floor: z.number().int().min(0).optional(),
  description: z.string().max(500).optional().nullable(),
  view: z.string().max(100).optional().nullable(),
  notes: z.string().max(1000).optional().nullable(),
});

const updateRoomStatusSchema = z.object({
  operationalStatus: z.enum([
    'AVAILABLE',
    'OUT_OF_ORDER',
    'UNDER_MAINTENANCE',
    'BLOCKED',
  ]),
});

const listRoomsSchema = z.object({
  hotelId: z.string().uuid().optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
  operationalStatus: z
    .enum(['AVAILABLE', 'OUT_OF_ORDER', 'UNDER_MAINTENANCE', 'BLOCKED'])
    .optional(),
  floor: z.coerce.number().int().optional(),
  roomTypeId: z.string().uuid().optional(),
});

// ─── Route factory ────────────────────────────────────────────────────────────

export function createRoomsRouter(
  eventPublisher: HotelEventPublisher,
): Router {
  const router = Router();
  const db = getDb();

  // GET /rooms?hotelId=
  router.get('/', async (req: Request, res: Response, next: NextFunction) => {
    try {
      const requestingOrgId = req.headers['x-organization-id'] as
        | string
        | undefined;

      const {
        hotelId,
        page,
        limit,
        operationalStatus,
        floor,
        roomTypeId,
      } = listRoomsSchema.parse(req.query);

      if (!hotelId) {
        return next(
          createHttpError(
            'hotelId query parameter required',
            400,
            'BAD_REQUEST',
          ),
        );
      }

      // Verify hotel belongs to org
      const hotel = await db.hotel.findFirst({
        where: { id: hotelId, deletedAt: null },
      });

      if (!hotel) {
        return next(createHttpError('Hotel not found', 404, 'NOT_FOUND'));
      }

      if (requestingOrgId && hotel.organizationId !== requestingOrgId) {
        return next(createHttpError('Forbidden', 403, 'FORBIDDEN'));
      }

      const skip = (page - 1) * limit;

      const where: Prisma.RoomWhereInput = {
        hotelId,
        deletedAt: null,
        ...(operationalStatus !== undefined && { operationalStatus }),
        ...(floor !== undefined && { floor }),
        ...(roomTypeId !== undefined && { roomTypeId }),
      };

      const [rooms, total] = await Promise.all([
        db.room.findMany({
          where,
          skip,
          take: limit,
          orderBy: [{ floor: 'asc' }, { roomNumber: 'asc' }],
          include: {
            roomType: {
              select: {
                id: true,
                name: true,
                bedType: true,
                maxOccupancy: true,
                basePrice: true,
              },
            },
          },
        }),
        db.room.count({ where }),
      ]);

      return res.status(200).json({
        success: true,
        data: rooms.map((r) => ({
          id: r.id,
          hotelId: r.hotelId,
          organizationId: r.organizationId,
          roomTypeId: r.roomTypeId,
          roomNumber: r.roomNumber,
          floor: r.floor,
          description: r.description,
          view: r.view,
          operationalStatus: r.operationalStatus,
          housekeepingStatus: r.housekeepingStatus,
          occupancyStatus: r.occupancyStatus,
          maintenanceStatus: r.maintenanceStatus,
          notes: r.notes,
          lastCleanedAt: r.lastCleanedAt,
          createdAt: r.createdAt,
          updatedAt: r.updatedAt,
          roomType: r.roomType
            ? {
                ...r.roomType,
                basePrice: r.roomType.basePrice.toNumber(),
              }
            : null,
        })),
        meta: {
          correlationId: req.correlationId,
          pagination: {
            page,
            limit,
            total,
            totalPages: Math.ceil(total / limit),
          },
        },
      });
    } catch (err) {
      return next(err);
    }
  });

  // POST /rooms
  router.post('/', async (req: Request, res: Response, next: NextFunction) => {
    try {
      const requestingOrgId = req.headers['x-organization-id'] as
        | string
        | undefined;

      if (!requestingOrgId) {
        return next(
          createHttpError(
            'Missing x-organization-id header',
            401,
            'UNAUTHORIZED',
          ),
        );
      }

      const body = createRoomSchema.parse(req.body);

      // Verify hotel belongs to org
      const hotel = await db.hotel.findFirst({
        where: { id: body.hotelId, deletedAt: null },
      });

      if (!hotel) {
        return next(createHttpError('Hotel not found', 404, 'NOT_FOUND'));
      }

      if (hotel.organizationId !== requestingOrgId) {
        return next(createHttpError('Forbidden', 403, 'FORBIDDEN'));
      }

      // Verify room type belongs to hotel
      const roomType = await db.roomType.findFirst({
        where: { id: body.roomTypeId, hotelId: body.hotelId, deletedAt: null },
      });

      if (!roomType) {
        return next(
          createHttpError(
            'Room type not found for this hotel',
            404,
            'NOT_FOUND',
          ),
        );
      }

      // Create room and update Hotel.totalRooms + RoomType.totalRooms atomically
      const room = await db.$transaction(async (tx) => {
        const newRoom = await tx.room.create({
          data: {
            hotelId: body.hotelId,
            organizationId: requestingOrgId,
            roomTypeId: body.roomTypeId,
            roomNumber: body.roomNumber,
            floor: body.floor,
            description: body.description ?? null,
            view: body.view ?? null,
            notes: body.notes ?? null,
          },
        });

        // Update denormalized counts
        await tx.hotel.update({
          where: { id: body.hotelId },
          data: { totalRooms: { increment: 1 } },
        });

        await tx.roomType.update({
          where: { id: body.roomTypeId },
          data: { totalRooms: { increment: 1 } },
        });

        return newRoom;
      });

      // Publish event (fire-and-forget)
      eventPublisher
        .roomCreated(room.id, body.hotelId, requestingOrgId, room.roomNumber)
        .catch(() => undefined);

      return res.status(201).json({
        success: true,
        data: room,
        meta: { correlationId: req.correlationId },
      });
    } catch (err) {
      return next(err);
    }
  });

  // GET /rooms/:id
  router.get(
    '/:id',
    async (req: Request, res: Response, next: NextFunction) => {
      try {
        const roomId = req.params['id'];
        const requestingOrgId = req.headers['x-organization-id'] as
          | string
          | undefined;

        if (!roomId) {
          return next(createHttpError('Room ID required', 400, 'BAD_REQUEST'));
        }

        const room = await db.room.findFirst({
          where: { id: roomId, deletedAt: null },
          include: {
            roomType: true,
          },
        });

        if (!room) {
          return next(createHttpError('Room not found', 404, 'NOT_FOUND'));
        }

        if (requestingOrgId && room.organizationId !== requestingOrgId) {
          return next(createHttpError('Forbidden', 403, 'FORBIDDEN'));
        }

        return res.status(200).json({
          success: true,
          data: {
            id: room.id,
            hotelId: room.hotelId,
            organizationId: room.organizationId,
            roomTypeId: room.roomTypeId,
            roomNumber: room.roomNumber,
            floor: room.floor,
            description: room.description,
            view: room.view,
            operationalStatus: room.operationalStatus,
            housekeepingStatus: room.housekeepingStatus,
            occupancyStatus: room.occupancyStatus,
            maintenanceStatus: room.maintenanceStatus,
            notes: room.notes,
            lastCleanedAt: room.lastCleanedAt,
            createdAt: room.createdAt,
            updatedAt: room.updatedAt,
            roomType: room.roomType
              ? {
                  ...room.roomType,
                  basePrice: room.roomType.basePrice.toNumber(),
                  sizeM2: room.roomType.sizeM2
                    ? room.roomType.sizeM2.toNumber()
                    : null,
                }
              : null,
          },
          meta: { correlationId: req.correlationId },
        });
      } catch (err) {
        return next(err);
      }
    },
  );

  // PUT /rooms/:id
  router.put(
    '/:id',
    async (req: Request, res: Response, next: NextFunction) => {
      try {
        const roomId = req.params['id'];
        const requestingOrgId = req.headers['x-organization-id'] as
          | string
          | undefined;

        if (!roomId) {
          return next(createHttpError('Room ID required', 400, 'BAD_REQUEST'));
        }

        const body = updateRoomSchema.parse(req.body);

        const existing = await db.room.findFirst({
          where: { id: roomId, deletedAt: null },
        });

        if (!existing) {
          return next(createHttpError('Room not found', 404, 'NOT_FOUND'));
        }

        if (requestingOrgId && existing.organizationId !== requestingOrgId) {
          return next(createHttpError('Forbidden', 403, 'FORBIDDEN'));
        }

        // If roomTypeId is changing, verify new type belongs to same hotel
        if (
          body.roomTypeId !== undefined &&
          body.roomTypeId !== existing.roomTypeId
        ) {
          const newRoomType = await db.roomType.findFirst({
            where: {
              id: body.roomTypeId,
              hotelId: existing.hotelId,
              deletedAt: null,
            },
          });
          if (!newRoomType) {
            return next(
              createHttpError(
                'Room type not found for this hotel',
                404,
                'NOT_FOUND',
              ),
            );
          }
        }

        const updated = await db.room.update({
          where: { id: roomId },
          data: {
            ...(body.roomTypeId !== undefined && {
              roomTypeId: body.roomTypeId,
            }),
            ...(body.roomNumber !== undefined && {
              roomNumber: body.roomNumber,
            }),
            ...(body.floor !== undefined && { floor: body.floor }),
            ...(body.description !== undefined && {
              description: body.description,
            }),
            ...(body.view !== undefined && { view: body.view }),
            ...(body.notes !== undefined && { notes: body.notes }),
          },
        });

        return res.status(200).json({
          success: true,
          data: updated,
          meta: { correlationId: req.correlationId },
        });
      } catch (err) {
        return next(err);
      }
    },
  );

  // PATCH /rooms/:id/status
  router.patch(
    '/:id/status',
    async (req: Request, res: Response, next: NextFunction) => {
      try {
        const roomId = req.params['id'];
        const requestingOrgId = req.headers['x-organization-id'] as
          | string
          | undefined;

        if (!roomId) {
          return next(createHttpError('Room ID required', 400, 'BAD_REQUEST'));
        }

        const body = updateRoomStatusSchema.parse(req.body);

        const existing = await db.room.findFirst({
          where: { id: roomId, deletedAt: null },
        });

        if (!existing) {
          return next(createHttpError('Room not found', 404, 'NOT_FOUND'));
        }

        if (requestingOrgId && existing.organizationId !== requestingOrgId) {
          return next(createHttpError('Forbidden', 403, 'FORBIDDEN'));
        }

        const updated = await db.room.update({
          where: { id: roomId },
          data: { operationalStatus: body.operationalStatus },
        });

        return res.status(200).json({
          success: true,
          data: {
            id: updated.id,
            operationalStatus: updated.operationalStatus,
            updatedAt: updated.updatedAt,
          },
          meta: { correlationId: req.correlationId },
        });
      } catch (err) {
        return next(err);
      }
    },
  );

  return router;
}
