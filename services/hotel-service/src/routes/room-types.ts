import { Router, Request, Response, NextFunction } from 'express';
import { z } from 'zod';
import { Prisma } from '@prisma/client';
import { getDb } from '../db';
import { HotelEventPublisher } from '../events';
import { createHttpError } from '../middleware';

// ─── Helpers ──────────────────────────────────────────────────────────────────

function slugify(name: string): string {
  return name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
}

// ─── Validation schemas ───────────────────────────────────────────────────────

const bedTypeEnum = z.enum([
  'KING',
  'QUEEN',
  'DOUBLE',
  'TWIN',
  'SINGLE',
  'BUNK',
  'SOFA_BED',
  'CALIFORNIA_KING',
]);

const createRoomTypeSchema = z.object({
  hotelId: z.string().uuid(),
  name: z.string().min(1).max(100),
  slug: z.string().min(1).max(100).optional(),
  description: z.string().optional().nullable(),
  basePrice: z.number().positive(),
  maxAdults: z.number().int().min(1).default(2),
  maxChildren: z.number().int().min(0).default(0),
  maxOccupancy: z.number().int().min(1).default(2),
  bedType: bedTypeEnum.default('QUEEN'),
  sizeM2: z.number().positive().optional().nullable(),
  amenities: z.array(z.string()).default([]),
});

const updateRoomTypeSchema = z.object({
  name: z.string().min(1).max(100).optional(),
  description: z.string().optional().nullable(),
  basePrice: z.number().positive().optional(),
  maxAdults: z.number().int().min(1).optional(),
  maxChildren: z.number().int().min(0).optional(),
  maxOccupancy: z.number().int().min(1).optional(),
  bedType: bedTypeEnum.optional(),
  sizeM2: z.number().positive().optional().nullable(),
  amenities: z.array(z.string()).optional(),
});

const paginationSchema = z.object({
  hotelId: z.string().uuid().optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
});

// ─── Route factory ────────────────────────────────────────────────────────────

export function createRoomTypesRouter(
  eventPublisher: HotelEventPublisher,
): Router {
  const router = Router();
  const db = getDb();

  // GET /room-types?hotelId=&page=&limit=
  router.get('/', async (req: Request, res: Response, next: NextFunction) => {
    try {
      const requestingOrgId = req.headers['x-organization-id'] as
        | string
        | undefined;

      const { hotelId, page, limit } = paginationSchema.parse(req.query);

      if (!hotelId) {
        return next(
          createHttpError(
            'hotelId query parameter required',
            400,
            'BAD_REQUEST',
          ),
        );
      }

      // Verify hotel exists and belongs to org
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

      const where: Prisma.RoomTypeWhereInput = {
        hotelId,
        deletedAt: null,
      };

      const [roomTypes, total] = await Promise.all([
        db.roomType.findMany({
          where,
          skip,
          take: limit,
          orderBy: { name: 'asc' },
          include: {
            _count: { select: { rooms: true } },
          },
        }),
        db.roomType.count({ where }),
      ]);

      return res.status(200).json({
        success: true,
        data: roomTypes.map((rt) => ({
          id: rt.id,
          hotelId: rt.hotelId,
          organizationId: rt.organizationId,
          name: rt.name,
          slug: rt.slug,
          description: rt.description,
          basePrice: rt.basePrice.toNumber(),
          maxAdults: rt.maxAdults,
          maxChildren: rt.maxChildren,
          maxOccupancy: rt.maxOccupancy,
          bedType: rt.bedType,
          sizeM2: rt.sizeM2 ? rt.sizeM2.toNumber() : null,
          amenities: rt.amenities,
          status: rt.status,
          totalRooms: rt.totalRooms,
          createdAt: rt.createdAt,
          updatedAt: rt.updatedAt,
          roomsCount: rt._count.rooms,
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

  // POST /room-types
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

      const body = createRoomTypeSchema.parse(req.body);

      // Verify hotel exists and belongs to org
      const hotel = await db.hotel.findFirst({
        where: { id: body.hotelId, deletedAt: null },
      });

      if (!hotel) {
        return next(createHttpError('Hotel not found', 404, 'NOT_FOUND'));
      }

      if (hotel.organizationId !== requestingOrgId) {
        return next(createHttpError('Forbidden', 403, 'FORBIDDEN'));
      }

      const slug =
        body.slug ??
        slugify(body.name) + '-' + Math.random().toString(36).slice(2, 7);

      const roomType = await db.roomType.create({
        data: {
          hotelId: body.hotelId,
          organizationId: requestingOrgId,
          name: body.name,
          slug,
          description: body.description ?? null,
          basePrice: new Prisma.Decimal(body.basePrice),
          maxAdults: body.maxAdults,
          maxChildren: body.maxChildren,
          maxOccupancy: body.maxOccupancy,
          bedType: body.bedType,
          sizeM2: body.sizeM2 != null ? new Prisma.Decimal(body.sizeM2) : null,
          amenities: body.amenities,
        },
      });

      // Publish event (fire-and-forget)
      eventPublisher
        .roomTypeCreated(
          roomType.id,
          body.hotelId,
          requestingOrgId,
          roomType.name,
        )
        .catch(() => undefined);

      return res.status(201).json({
        success: true,
        data: {
          ...roomType,
          basePrice: roomType.basePrice.toNumber(),
          sizeM2: roomType.sizeM2 ? roomType.sizeM2.toNumber() : null,
        },
        meta: { correlationId: req.correlationId },
      });
    } catch (err) {
      return next(err);
    }
  });

  // GET /room-types/:id
  router.get(
    '/:id',
    async (req: Request, res: Response, next: NextFunction) => {
      try {
        const roomTypeId = req.params['id'];
        const requestingOrgId = req.headers['x-organization-id'] as
          | string
          | undefined;

        if (!roomTypeId) {
          return next(
            createHttpError('Room type ID required', 400, 'BAD_REQUEST'),
          );
        }

        const roomType = await db.roomType.findFirst({
          where: { id: roomTypeId, deletedAt: null },
          include: {
            _count: { select: { rooms: true } },
          },
        });

        if (!roomType) {
          return next(
            createHttpError('Room type not found', 404, 'NOT_FOUND'),
          );
        }

        if (requestingOrgId && roomType.organizationId !== requestingOrgId) {
          return next(createHttpError('Forbidden', 403, 'FORBIDDEN'));
        }

        return res.status(200).json({
          success: true,
          data: {
            id: roomType.id,
            hotelId: roomType.hotelId,
            organizationId: roomType.organizationId,
            name: roomType.name,
            slug: roomType.slug,
            description: roomType.description,
            basePrice: roomType.basePrice.toNumber(),
            maxAdults: roomType.maxAdults,
            maxChildren: roomType.maxChildren,
            maxOccupancy: roomType.maxOccupancy,
            bedType: roomType.bedType,
            sizeM2: roomType.sizeM2 ? roomType.sizeM2.toNumber() : null,
            amenities: roomType.amenities,
            status: roomType.status,
            totalRooms: roomType.totalRooms,
            createdAt: roomType.createdAt,
            updatedAt: roomType.updatedAt,
            roomsCount: roomType._count.rooms,
          },
          meta: { correlationId: req.correlationId },
        });
      } catch (err) {
        return next(err);
      }
    },
  );

  // PUT /room-types/:id
  router.put(
    '/:id',
    async (req: Request, res: Response, next: NextFunction) => {
      try {
        const roomTypeId = req.params['id'];
        const requestingOrgId = req.headers['x-organization-id'] as
          | string
          | undefined;

        if (!roomTypeId) {
          return next(
            createHttpError('Room type ID required', 400, 'BAD_REQUEST'),
          );
        }

        const body = updateRoomTypeSchema.parse(req.body);

        const existing = await db.roomType.findFirst({
          where: { id: roomTypeId, deletedAt: null },
        });

        if (!existing) {
          return next(
            createHttpError('Room type not found', 404, 'NOT_FOUND'),
          );
        }

        if (requestingOrgId && existing.organizationId !== requestingOrgId) {
          return next(createHttpError('Forbidden', 403, 'FORBIDDEN'));
        }

        const updated = await db.roomType.update({
          where: { id: roomTypeId },
          data: {
            ...(body.name !== undefined && { name: body.name }),
            ...(body.description !== undefined && {
              description: body.description,
            }),
            ...(body.basePrice !== undefined && {
              basePrice: new Prisma.Decimal(body.basePrice),
            }),
            ...(body.maxAdults !== undefined && { maxAdults: body.maxAdults }),
            ...(body.maxChildren !== undefined && {
              maxChildren: body.maxChildren,
            }),
            ...(body.maxOccupancy !== undefined && {
              maxOccupancy: body.maxOccupancy,
            }),
            ...(body.bedType !== undefined && { bedType: body.bedType }),
            ...(body.sizeM2 !== undefined && {
              sizeM2:
                body.sizeM2 != null ? new Prisma.Decimal(body.sizeM2) : null,
            }),
            ...(body.amenities !== undefined && { amenities: body.amenities }),
          },
        });

        return res.status(200).json({
          success: true,
          data: {
            ...updated,
            basePrice: updated.basePrice.toNumber(),
            sizeM2: updated.sizeM2 ? updated.sizeM2.toNumber() : null,
          },
          meta: { correlationId: req.correlationId },
        });
      } catch (err) {
        return next(err);
      }
    },
  );

  // DELETE /room-types/:id
  router.delete(
    '/:id',
    async (req: Request, res: Response, next: NextFunction) => {
      try {
        const roomTypeId = req.params['id'];
        const requestingOrgId = req.headers['x-organization-id'] as
          | string
          | undefined;

        if (!roomTypeId) {
          return next(
            createHttpError('Room type ID required', 400, 'BAD_REQUEST'),
          );
        }

        const existing = await db.roomType.findFirst({
          where: { id: roomTypeId, deletedAt: null },
        });

        if (!existing) {
          return next(
            createHttpError('Room type not found', 404, 'NOT_FOUND'),
          );
        }

        if (requestingOrgId && existing.organizationId !== requestingOrgId) {
          return next(createHttpError('Forbidden', 403, 'FORBIDDEN'));
        }

        // Block deletion if active rooms reference this type
        const activeRoomsCount = await db.room.count({
          where: {
            roomTypeId,
            deletedAt: null,
            operationalStatus: {
              notIn: ['OUT_OF_ORDER'],
            },
          },
        });

        if (activeRoomsCount > 0) {
          return next(
            createHttpError(
              `Cannot delete room type: ${activeRoomsCount} active room(s) are still using it`,
              409,
              'CONFLICT',
            ),
          );
        }

        // Soft-delete
        await db.roomType.update({
          where: { id: roomTypeId },
          data: { deletedAt: new Date() },
        });

        return res.status(200).json({
          success: true,
          data: null,
          meta: { correlationId: req.correlationId },
        });
      } catch (err) {
        return next(err);
      }
    },
  );

  return router;
}
