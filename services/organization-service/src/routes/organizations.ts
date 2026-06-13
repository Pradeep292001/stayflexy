import { Router, Request, Response, NextFunction } from 'express';
import { z } from 'zod';
import { getDb } from '../db';
import { OrgEventPublisher } from '../events';
import { createHttpError } from '../middleware';

// ─── Validation schemas ────────────────────────────────────────────────────────

const updateOrgSchema = z.object({
  name: z.string().min(1).max(200).optional(),
  legalName: z.string().max(300).optional(),
  email: z.string().email().optional(),
  phone: z.string().max(20).optional(),
  website: z.string().url().optional().nullable(),
  addressLine1: z.string().max(255).optional().nullable(),
  addressLine2: z.string().max(255).optional().nullable(),
  city: z.string().max(100).optional().nullable(),
  state: z.string().max(100).optional().nullable(),
  country: z.string().length(2).optional(),
  postalCode: z.string().max(20).optional().nullable(),
});

const addMemberSchema = z.object({
  userId: z.string().uuid(),
  roleId: z.string().uuid().optional(),
});

const paginationSchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
});

// ─── Route factory ─────────────────────────────────────────────────────────────

export function createOrganizationsRouter(
  eventPublisher: OrgEventPublisher,
): Router {
  const router = Router();
  const db = getDb();

  // GET /organizations/:id
  router.get(
    '/:id',
    async (req: Request, res: Response, next: NextFunction) => {
      try {
        const orgId = req.params['id'];
        const requestingOrgId = req.headers['x-organization-id'] as
          | string
          | undefined;

        if (!orgId) {
          return next(createHttpError('Organization ID required', 400, 'BAD_REQUEST'));
        }

        const org = await db.organization.findFirst({
          where: { id: orgId, deletedAt: null },
          include: {
            _count: {
              select: {
                members: { where: { removedAt: null } },
                hotels: { where: { deletedAt: null } },
              },
            },
          },
        });

        if (!org) {
          return next(createHttpError('Organization not found', 404, 'NOT_FOUND'));
        }

        // Org isolation: caller must belong to the org (unless no org header = gateway bypass)
        if (requestingOrgId && org.id !== requestingOrgId) {
          return next(createHttpError('Forbidden', 403, 'FORBIDDEN'));
        }

        return res.status(200).json({
          success: true,
          data: {
            id: org.id,
            name: org.name,
            legalName: org.legalName,
            slug: org.slug,
            plan: org.plan,
            status: org.status,
            email: org.email,
            phone: org.phone,
            website: org.website,
            logoUrl: org.logoUrl,
            addressLine1: org.addressLine1,
            addressLine2: org.addressLine2,
            city: org.city,
            state: org.state,
            country: org.country,
            postalCode: org.postalCode,
            maxHotels: org.maxHotels,
            ownerId: org.ownerId,
            createdAt: org.createdAt,
            updatedAt: org.updatedAt,
            membersCount: org._count.members,
            hotelsCount: org._count.hotels,
          },
          meta: { correlationId: req.correlationId },
        });
      } catch (err) {
        return next(err);
      }
    },
  );

  // PUT /organizations/:id
  router.put(
    '/:id',
    async (req: Request, res: Response, next: NextFunction) => {
      try {
        const orgId = req.params['id'];
        const requestingOrgId = req.headers['x-organization-id'] as
          | string
          | undefined;

        if (!orgId) {
          return next(createHttpError('Organization ID required', 400, 'BAD_REQUEST'));
        }

        if (requestingOrgId && orgId !== requestingOrgId) {
          return next(createHttpError('Forbidden', 403, 'FORBIDDEN'));
        }

        const body = updateOrgSchema.parse(req.body);

        const existing = await db.organization.findFirst({
          where: { id: orgId, deletedAt: null },
        });

        if (!existing) {
          return next(createHttpError('Organization not found', 404, 'NOT_FOUND'));
        }

        const updated = await db.organization.update({
          where: { id: orgId },
          data: {
            ...(body.name !== undefined && { name: body.name }),
            ...(body.legalName !== undefined && { legalName: body.legalName }),
            ...(body.email !== undefined && { email: body.email }),
            ...(body.phone !== undefined && { phone: body.phone }),
            ...(body.website !== undefined && { website: body.website }),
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

  // GET /organizations/:id/members
  router.get(
    '/:id/members',
    async (req: Request, res: Response, next: NextFunction) => {
      try {
        const orgId = req.params['id'];
        const requestingOrgId = req.headers['x-organization-id'] as
          | string
          | undefined;

        if (!orgId) {
          return next(createHttpError('Organization ID required', 400, 'BAD_REQUEST'));
        }

        if (requestingOrgId && orgId !== requestingOrgId) {
          return next(createHttpError('Forbidden', 403, 'FORBIDDEN'));
        }

        const { page, limit } = paginationSchema.parse(req.query);
        const skip = (page - 1) * limit;

        const [members, total] = await Promise.all([
          db.organizationMember.findMany({
            where: { organizationId: orgId, removedAt: null },
            skip,
            take: limit,
            orderBy: { joinedAt: 'desc' },
            include: {
              // no direct join on User available without extra relation — fetch separately
            },
          }),
          db.organizationMember.count({
            where: { organizationId: orgId, removedAt: null },
          }),
        ]);

        // Fetch user details for members
        const userIds = members.map((m) => m.userId);
        const users = await db.user.findMany({
          where: { id: { in: userIds } },
          select: {
            id: true,
            email: true,
            firstName: true,
            lastName: true,
            phone: true,
            primaryRole: true,
            status: true,
          },
        });

        const userMap = new Map(users.map((u) => [u.id, u]));

        const enriched = members.map((m) => ({
          id: m.id,
          organizationId: m.organizationId,
          userId: m.userId,
          isOwner: m.isOwner,
          joinedAt: m.joinedAt,
          user: userMap.get(m.userId) ?? null,
        }));

        return res.status(200).json({
          success: true,
          data: enriched,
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
    },
  );

  // POST /organizations/:id/members
  router.post(
    '/:id/members',
    async (req: Request, res: Response, next: NextFunction) => {
      try {
        const orgId = req.params['id'];
        const requestingUserId = req.headers['x-user-id'] as
          | string
          | undefined;
        const requestingOrgId = req.headers['x-organization-id'] as
          | string
          | undefined;

        if (!orgId) {
          return next(createHttpError('Organization ID required', 400, 'BAD_REQUEST'));
        }

        if (requestingOrgId && orgId !== requestingOrgId) {
          return next(createHttpError('Forbidden', 403, 'FORBIDDEN'));
        }

        const body = addMemberSchema.parse(req.body);

        // Verify org exists
        const org = await db.organization.findFirst({
          where: { id: orgId, deletedAt: null },
        });
        if (!org) {
          return next(createHttpError('Organization not found', 404, 'NOT_FOUND'));
        }

        // Verify user exists
        const user = await db.user.findFirst({
          where: { id: body.userId, deletedAt: null },
        });
        if (!user) {
          return next(createHttpError('User not found', 404, 'NOT_FOUND'));
        }

        // Check if already a member
        const existingMember = await db.organizationMember.findFirst({
          where: {
            organizationId: orgId,
            userId: body.userId,
            removedAt: null,
          },
        });
        if (existingMember) {
          return next(
            createHttpError('User is already a member of this organization', 409, 'CONFLICT'),
          );
        }

        const member = await db.$transaction(async (tx) => {
          // Create membership
          const newMember = await tx.organizationMember.create({
            data: {
              organizationId: orgId,
              userId: body.userId,
              isOwner: false,
            },
          });

          // Update user's organizationId if not set
          await tx.user.update({
            where: { id: body.userId },
            data: { organizationId: orgId },
          });

          // Optionally assign role
          if (body.roleId) {
            const role = await tx.role.findFirst({
              where: { id: body.roleId },
            });
            if (role) {
              await tx.userRole.create({
                data: {
                  userId: body.userId,
                  roleId: body.roleId,
                  organizationId: orgId,
                  assignedById: requestingUserId ?? null,
                },
              });
            }
          }

          return newMember;
        });

        // Publish event (fire-and-forget)
        eventPublisher
          .memberAdded(orgId, body.userId, requestingUserId ?? '')
          .catch(() => undefined);

        return res.status(201).json({
          success: true,
          data: member,
          meta: { correlationId: req.correlationId },
        });
      } catch (err) {
        return next(err);
      }
    },
  );

  // DELETE /organizations/:id/members/:userId
  router.delete(
    '/:id/members/:userId',
    async (req: Request, res: Response, next: NextFunction) => {
      try {
        const orgId = req.params['id'];
        const targetUserId = req.params['userId'];
        const requestingUserId = req.headers['x-user-id'] as
          | string
          | undefined;
        const requestingOrgId = req.headers['x-organization-id'] as
          | string
          | undefined;

        if (!orgId || !targetUserId) {
          return next(createHttpError('Organization ID and user ID required', 400, 'BAD_REQUEST'));
        }

        if (requestingOrgId && orgId !== requestingOrgId) {
          return next(createHttpError('Forbidden', 403, 'FORBIDDEN'));
        }

        const member = await db.organizationMember.findFirst({
          where: {
            organizationId: orgId,
            userId: targetUserId,
            removedAt: null,
          },
        });

        if (!member) {
          return next(createHttpError('Member not found', 404, 'NOT_FOUND'));
        }

        if (member.isOwner) {
          return next(
            createHttpError('Cannot remove the organization owner', 400, 'CANNOT_REMOVE_OWNER'),
          );
        }

        await db.organizationMember.update({
          where: { id: member.id },
          data: { removedAt: new Date() },
        });

        // Publish event (fire-and-forget)
        eventPublisher
          .memberRemoved(orgId, targetUserId, requestingUserId ?? '')
          .catch(() => undefined);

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
