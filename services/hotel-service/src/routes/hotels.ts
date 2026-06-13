import { Router, Request, Response, NextFunction } from 'express';
import { z } from 'zod';
import { getDb } from '../db';
import { HotelEventPublisher } from '../events';
import { createHttpError } from '../middleware';
import type { Prisma } from '@prisma/client';

// ─── Helpers ──────────────────────────────────────────────────────────────────

function serializeDecimal(
  val: { toNumber(): number } | null | undefined,
): number | null {
  if (val == null) return null;
  return val.toNumber();
}

function slugify(name: string): string {
  return name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
}

// ─── Validation schemas ───────────────────────────────────────────────────────

const createHotelSchema = z.object({
  name: z.string().min(1).max(200),
  slug: z.string().min(1).max(64).optional(),
  hotelCode: z.string().max(20).optional(),
  category: z.enum([
    'BUDGET',
    'ECONOMY',
    'MIDSCALE',
    'UPSCALE',
    'LUXURY',
    'BOUTIQUE',
    'RESORT',
    'HOSTEL',
  ]),
  starRating: z.number().int().min(1).max(5).default(3),
  email: z.string().email(),
  phone: z.string().max(20),
  website: z.string().url().optional().nullable(),
  description: z.string().optional().nullable(),
  timezone: z.string().default('UTC'),
  currency: z.string().length(3).default('USD'),
  addressLine1: z.string().max(255),
  addressLine2: z.string().max(255).optional().nullable(),
  city: z.string().max(100),
  state: z.string().max(100).optional().nullable(),
  country: z.string().length(2),
  postalCode: z.string().max(20).optional().nullable(),
  latitude: z.number().min(-90).max(90).optional().nullable(),
  longitude: z.number().min(-180).max(180).optional().nullable(),
  checkInTime: z.string().regex(/^\d{2}:\d{2}$/).default('14:00'),
  checkOutTime: z.string().regex(/^\d{2}:\d{2}$/).default('11:00'),
  amenities: z.array(z.string()).default([]),
});

const updateHotelSchema = createHotelSchema.partial().omit({ slug: true });

const updateStatusSchema = z.object({
  status: z.enum(['ACTIVE', 'INACTIVE', 'UNDER_MAINTENANCE', 'CLOSED']),
});

const updateOperationalStatusSchema = z.object({
  operationalStatus: z.enum([
    'OPEN',
    'CLOSED_TEMPORARILY',
    'CLOSED_PERMANENTLY',
    'UNDER_RENOVATION',
    'PRE_OPENING',
  ]),
});

const paginationSchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
  status: z
    .enum(['ACTIVE', 'INACTIVE', 'UNDER_MAINTENANCE', 'CLOSED'])
    .optional(),
});

// ─── Route factory ────────────────────────────────────────────────────────────

export function createHotelsRouter(
  eventPublisher: HotelEventPublisher,
): Router {
  const router = Router();
  const db = getDb();

  // GET /hotels?organizationId=
  router.get('/', async (req: Request, res: Response, next: NextFunction) => {
    try {
      const organizationId =
        (req.query['organizationId'] as string | undefined) ??
        (req.headers['x-organization-id'] as string | undefined);

      if (!organizationId) {
        return next(
          createHttpError(
            'organizationId query parameter required',
            400,
            'BAD_REQUEST',
          ),
        );
      }

      const requestingOrgId = req.headers['x-organization-id'] as
        | string
        | undefined;
      if (requestingOrgId && organizationId !== requestingOrgId) {
        return next(createHttpError('Forbidden', 403, 'FORBIDDEN'));
      }

      const { page, limit, status } = paginationSchema.parse(req.query);
      const skip = (page - 1) * limit;

      const where: Prisma.HotelWhereInput = {
        organizationId,
        deletedAt: null,
        ...(status !== undefined && { status }),
      };

      const [hotels, total] = await Promise.all([
        db.hotel.findMany({
          where,
          skip,
          take: limit,
          orderBy: { createdAt: 'desc' },
          include: {
            _count: {
              select: {
                rooms: { where: { deletedAt: null } },
                roomTypes: { where: { deletedAt: null } },
              },
            },
          },
        }),
        db.hotel.count({ where }),
      ]);

      return res.status(200).json({
        success: true,
        data: hotels.map((h) => ({
          id: h.id,
          name: h.name,
          slug: h.slug,
          hotelCode: h.hotelCode,
          organizationId: h.organizationId,
          status: h.status,
          operationalStatus: h.operationalStatus,
          category: h.category,
          starRating: h.starRating,
          email: h.email,
          phone: h.phone,
          city: h.city,
          country: h.country,
          timezone: h.timezone,
          currency: h.currency,
          totalRooms: h.totalRooms,
          roomsCount: h._count.rooms,
          roomTypesCount: h._count.roomTypes,
          createdAt: h.createdAt,
          updatedAt: h.updatedAt,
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

  // POST /hotels
  router.post('/', async (req: Request, res: Response, next: NextFunction) => {
    try {
      const organizationId = req.headers['x-organization-id'] as
        | string
        | undefined;

      if (!organizationId) {
        return next(
          createHttpError(
            'Missing x-organization-id header',
            401,
            'UNAUTHORIZED',
          ),
        );
      }

      const body = createHotelSchema.parse(req.body);

      // Verify org exists and check maxHotels limit
      const org = await db.organization.findFirst({
        where: { id: organizationId, deletedAt: null },
        include: {
          _count: { select: { hotels: { where: { deletedAt: null } } } },
        },
      });

      if (!org) {
        return next(
          createHttpError('Organization not found', 404, 'NOT_FOUND'),
        );
      }

      if (org._count.hotels >= org.maxHotels) {
        return next(
          createHttpError(
            `Organization has reached the maximum hotel limit (${org.maxHotels})`,
            422,
            'MAX_HOTELS_REACHED',
          ),
        );
      }

      const slug =
        body.slug ??
        slugify(body.name) + '-' + Math.random().toString(36).slice(2, 7);

      const hotel = await db.hotel.create({
        data: {
          name: body.name,
          slug,
          hotelCode: body.hotelCode ?? null,
          organizationId,
          category: body.category,
          starRating: body.starRating,
          email: body.email,
          phone: body.phone,
          website: body.website ?? null,
          description: body.description ?? null,
          timezone: body.timezone,
          currency: body.currency,
          addressLine1: body.addressLine1,
          addressLine2: body.addressLine2 ?? null,
          city: body.city,
          state: body.state ?? null,
          country: body.country,
          postalCode: body.postalCode ?? null,
          latitude: body.latitude ?? null,
          longitude: body.longitude ?? null,
          checkInTime: body.checkInTime,
          checkOutTime: body.checkOutTime,
          amenities: body.amenities,
        },
      });

      // Publish event (fire-and-forget)
      eventPublisher
        .hotelCreated(hotel.id, organizationId, hotel.name, hotel.slug)
        .catch(() => undefined);

      return res.status(201).json({
        success: true,
        data: {
          ...hotel,
          latitude: serializeDecimal(hotel.latitude),
          longitude: serializeDecimal(hotel.longitude),
        },
        meta: { correlationId: req.correlationId },
      });
    } catch (err) {
      return next(err);
    }
  });

  // GET /hotels/:id
  router.get(
    '/:id',
    async (req: Request, res: Response, next: NextFunction) => {
      try {
        const hotelId = req.params['id'];
        const requestingOrgId = req.headers['x-organization-id'] as
          | string
          | undefined;

        if (!hotelId) {
          return next(createHttpError('Hotel ID required', 400, 'BAD_REQUEST'));
        }

        const hotel = await db.hotel.findFirst({
          where: { id: hotelId, deletedAt: null },
          include: {
            roomTypes: {
              where: { deletedAt: null },
              select: {
                id: true,
                name: true,
                slug: true,
                basePrice: true,
                maxOccupancy: true,
                bedType: true,
                status: true,
                totalRooms: true,
              },
            },
            _count: {
              select: { rooms: { where: { deletedAt: null } } },
            },
          },
        });

        if (!hotel) {
          return next(createHttpError('Hotel not found', 404, 'NOT_FOUND'));
        }

        if (requestingOrgId && hotel.organizationId !== requestingOrgId) {
          return next(createHttpError('Forbidden', 403, 'FORBIDDEN'));
        }

        return res.status(200).json({
          success: true,
          data: {
            id: hotel.id,
            name: hotel.name,
            slug: hotel.slug,
            hotelCode: hotel.hotelCode,
            organizationId: hotel.organizationId,
            status: hotel.status,
            operationalStatus: hotel.operationalStatus,
            category: hotel.category,
            starRating: hotel.starRating,
            email: hotel.email,
            phone: hotel.phone,
            website: hotel.website,
            description: hotel.description,
            timezone: hotel.timezone,
            currency: hotel.currency,
            addressLine1: hotel.addressLine1,
            addressLine2: hotel.addressLine2,
            city: hotel.city,
            state: hotel.state,
            country: hotel.country,
            postalCode: hotel.postalCode,
            latitude: serializeDecimal(hotel.latitude),
            longitude: serializeDecimal(hotel.longitude),
            checkInTime: hotel.checkInTime,
            checkOutTime: hotel.checkOutTime,
            totalRooms: hotel.totalRooms,
            amenities: hotel.amenities,
            createdAt: hotel.createdAt,
            updatedAt: hotel.updatedAt,
            roomTypes: hotel.roomTypes.map((rt) => ({
              ...rt,
              basePrice: rt.basePrice.toNumber(),
            })),
            roomsCount: hotel._count.rooms,
          },
          meta: { correlationId: req.correlationId },
        });
      } catch (err) {
        return next(err);
      }
    },
  );

  // PUT /hotels/:id
  router.put(
    '/:id',
    async (req: Request, res: Response, next: NextFunction) => {
      try {
        const hotelId = req.params['id'];
        const requestingOrgId = req.headers['x-organization-id'] as
          | string
          | undefined;

        if (!hotelId) {
          return next(createHttpError('Hotel ID required', 400, 'BAD_REQUEST'));
        }

        const body = updateHotelSchema.parse(req.body);

        const existing = await db.hotel.findFirst({
          where: { id: hotelId, deletedAt: null },
        });

        if (!existing) {
          return next(createHttpError('Hotel not found', 404, 'NOT_FOUND'));
        }

        if (requestingOrgId && existing.organizationId !== requestingOrgId) {
          return next(createHttpError('Forbidden', 403, 'FORBIDDEN'));
        }

        const updated = await db.hotel.update({
          where: { id: hotelId },
          data: {
            ...(body.name !== undefined && { name: body.name }),
            ...(body.hotelCode !== undefined && { hotelCode: body.hotelCode }),
            ...(body.category !== undefined && { category: body.category }),
            ...(body.starRating !== undefined && {
              starRating: body.starRating,
            }),
            ...(body.email !== undefined && { email: body.email }),
            ...(body.phone !== undefined && { phone: body.phone }),
            ...(body.website !== undefined && { website: body.website }),
            ...(body.description !== undefined && {
              description: body.description,
            }),
            ...(body.timezone !== undefined && { timezone: body.timezone }),
            ...(body.currency !== undefined && { currency: body.currency }),
            ...(body.addressLine1 !== undefined && {
              addressLine1: body.addressLine1,
            }),
            ...(body.addressLine2 !== undefined && {
              addressLine2: body.addressLine2,
            }),
            ...(body.city !== undefined && { city: body.city }),
            ...(body.state !== undefined && { state: body.state }),
            ...(body.country !== undefined && { country: body.country }),
            ...(body.postalCode !== undefined && {
              postalCode: body.postalCode,
            }),
            ...(body.latitude !== undefined && { latitude: body.latitude }),
            ...(body.longitude !== undefined && {
              longitude: body.longitude,
            }),
            ...(body.checkInTime !== undefined && {
              checkInTime: body.checkInTime,
            }),
            ...(body.checkOutTime !== undefined && {
              checkOutTime: body.checkOutTime,
            }),
            ...(body.amenities !== undefined && { amenities: body.amenities }),
          },
        });

        // Publish event (fire-and-forget)
        eventPublisher
          .hotelUpdated(hotelId, existing.organizationId)
          .catch(() => undefined);

        return res.status(200).json({
          success: true,
          data: {
            ...updated,
            latitude: serializeDecimal(updated.latitude),
            longitude: serializeDecimal(updated.longitude),
          },
          meta: { correlationId: req.correlationId },
        });
      } catch (err) {
        return next(err);
      }
    },
  );

  // PATCH /hotels/:id/status
  router.patch(
    '/:id/status',
    async (req: Request, res: Response, next: NextFunction) => {
      try {
        const hotelId = req.params['id'];
        const requestingOrgId = req.headers['x-organization-id'] as
          | string
          | undefined;

        if (!hotelId) {
          return next(createHttpError('Hotel ID required', 400, 'BAD_REQUEST'));
        }

        const body = updateStatusSchema.parse(req.body);

        const existing = await db.hotel.findFirst({
          where: { id: hotelId, deletedAt: null },
        });

        if (!existing) {
          return next(createHttpError('Hotel not found', 404, 'NOT_FOUND'));
        }

        if (requestingOrgId && existing.organizationId !== requestingOrgId) {
          return next(createHttpError('Forbidden', 403, 'FORBIDDEN'));
        }

        const updated = await db.hotel.update({
          where: { id: hotelId },
          data: { status: body.status },
        });

        // Publish event (fire-and-forget)
        eventPublisher
          .hotelStatusChanged(hotelId, existing.organizationId, body.status)
          .catch(() => undefined);

        return res.status(200).json({
          success: true,
          data: {
            id: updated.id,
            status: updated.status,
            updatedAt: updated.updatedAt,
          },
          meta: { correlationId: req.correlationId },
        });
      } catch (err) {
        return next(err);
      }
    },
  );

  // PATCH /hotels/:id/operational-status
  router.patch(
    '/:id/operational-status',
    async (req: Request, res: Response, next: NextFunction) => {
      try {
        const hotelId = req.params['id'];
        const requestingOrgId = req.headers['x-organization-id'] as
          | string
          | undefined;

        if (!hotelId) {
          return next(createHttpError('Hotel ID required', 400, 'BAD_REQUEST'));
        }

        const body = updateOperationalStatusSchema.parse(req.body);

        const existing = await db.hotel.findFirst({
          where: { id: hotelId, deletedAt: null },
        });

        if (!existing) {
          return next(createHttpError('Hotel not found', 404, 'NOT_FOUND'));
        }

        if (requestingOrgId && existing.organizationId !== requestingOrgId) {
          return next(createHttpError('Forbidden', 403, 'FORBIDDEN'));
        }

        const updated = await db.hotel.update({
          where: { id: hotelId },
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
