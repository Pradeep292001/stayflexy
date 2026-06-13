import { Router, Request, Response, NextFunction } from 'express';
import { z } from 'zod';
import { getDb } from '../db';
import { OrgEventPublisher } from '../events';
import { createHttpError } from '../middleware';

// ─── Validation schemas ────────────────────────────────────────────────────────

const createRoleSchema = z.object({
  name: z.string().min(1).max(100),
  description: z.string().max(500).optional(),
  organizationId: z.string().uuid(),
});

const grantPermissionSchema = z.object({
  permissionId: z.string().uuid(),
});

// ─── Route factory ─────────────────────────────────────────────────────────────

export function createRolesRouter(eventPublisher: OrgEventPublisher): Router {
  const router = Router();
  const db = getDb();

  // GET /roles?organizationId=
  router.get('/', async (req: Request, res: Response, next: NextFunction) => {
    try {
      const organizationId = req.query['organizationId'] as string | undefined;
      const requestingOrgId = req.headers['x-organization-id'] as
        | string
        | undefined;

      if (!organizationId) {
        return next(
          createHttpError('organizationId query parameter required', 400, 'BAD_REQUEST'),
        );
      }

      if (requestingOrgId && organizationId !== requestingOrgId) {
        return next(createHttpError('Forbidden', 403, 'FORBIDDEN'));
      }

      const roles = await db.role.findMany({
        where: {
          OR: [
            { organizationId },
            { isSystem: true, organizationId: null },
          ],
        },
        include: {
          _count: { select: { rolePermissions: true, userRoles: true } },
        },
        orderBy: [{ isSystem: 'desc' }, { name: 'asc' }],
      });

      return res.status(200).json({
        success: true,
        data: roles.map((r) => ({
          id: r.id,
          name: r.name,
          description: r.description,
          organizationId: r.organizationId,
          isSystem: r.isSystem,
          createdAt: r.createdAt,
          updatedAt: r.updatedAt,
          permissionsCount: r._count.rolePermissions,
          assignedUsersCount: r._count.userRoles,
        })),
        meta: { correlationId: req.correlationId },
      });
    } catch (err) {
      return next(err);
    }
  });

  // POST /roles
  router.post('/', async (req: Request, res: Response, next: NextFunction) => {
    try {
      const requestingOrgId = req.headers['x-organization-id'] as
        | string
        | undefined;
      const requestingUserId = req.headers['x-user-id'] as string | undefined;

      const body = createRoleSchema.parse(req.body);

      if (requestingOrgId && body.organizationId !== requestingOrgId) {
        return next(createHttpError('Forbidden', 403, 'FORBIDDEN'));
      }

      // Verify organization exists
      const org = await db.organization.findFirst({
        where: { id: body.organizationId, deletedAt: null },
      });
      if (!org) {
        return next(createHttpError('Organization not found', 404, 'NOT_FOUND'));
      }

      // Prevent duplicate role names within org
      const existing = await db.role.findFirst({
        where: { name: body.name, organizationId: body.organizationId },
      });
      if (existing) {
        return next(
          createHttpError(
            'A role with this name already exists in the organization',
            409,
            'CONFLICT',
          ),
        );
      }

      const role = await db.role.create({
        data: {
          name: body.name,
          description: body.description ?? null,
          organizationId: body.organizationId,
          isSystem: false,
        },
      });

      // Publish event (fire-and-forget)
      eventPublisher
        .roleCreated(role.id, body.organizationId, role.name)
        .catch(() => undefined);

      void requestingUserId;

      return res.status(201).json({
        success: true,
        data: role,
        meta: { correlationId: req.correlationId },
      });
    } catch (err) {
      return next(err);
    }
  });

  // GET /roles/:id/permissions
  router.get(
    '/:id/permissions',
    async (req: Request, res: Response, next: NextFunction) => {
      try {
        const roleId = req.params['id'];
        const requestingOrgId = req.headers['x-organization-id'] as
          | string
          | undefined;

        if (!roleId) {
          return next(createHttpError('Role ID required', 400, 'BAD_REQUEST'));
        }

        const role = await db.role.findUnique({ where: { id: roleId } });
        if (!role) {
          return next(createHttpError('Role not found', 404, 'NOT_FOUND'));
        }

        // Org isolation: non-system roles must belong to caller's org
        if (
          requestingOrgId &&
          !role.isSystem &&
          role.organizationId !== requestingOrgId
        ) {
          return next(createHttpError('Forbidden', 403, 'FORBIDDEN'));
        }

        const rolePermissions = await db.rolePermission.findMany({
          where: { roleId },
          include: { permission: true },
          orderBy: { grantedAt: 'desc' },
        });

        return res.status(200).json({
          success: true,
          data: rolePermissions.map((rp) => ({
            id: rp.id,
            roleId: rp.roleId,
            permissionId: rp.permissionId,
            grantedAt: rp.grantedAt,
            permission: rp.permission,
          })),
          meta: { correlationId: req.correlationId },
        });
      } catch (err) {
        return next(err);
      }
    },
  );

  // POST /roles/:id/permissions
  router.post(
    '/:id/permissions',
    async (req: Request, res: Response, next: NextFunction) => {
      try {
        const roleId = req.params['id'];
        const requestingOrgId = req.headers['x-organization-id'] as
          | string
          | undefined;

        if (!roleId) {
          return next(createHttpError('Role ID required', 400, 'BAD_REQUEST'));
        }

        const body = grantPermissionSchema.parse(req.body);

        const role = await db.role.findUnique({ where: { id: roleId } });
        if (!role) {
          return next(createHttpError('Role not found', 404, 'NOT_FOUND'));
        }

        if (role.isSystem) {
          return next(
            createHttpError('Cannot modify system roles', 403, 'SYSTEM_ROLE'),
          );
        }

        if (requestingOrgId && role.organizationId !== requestingOrgId) {
          return next(createHttpError('Forbidden', 403, 'FORBIDDEN'));
        }

        // Verify permission exists
        const permission = await db.permission.findUnique({
          where: { id: body.permissionId },
        });
        if (!permission) {
          return next(createHttpError('Permission not found', 404, 'NOT_FOUND'));
        }

        // Check if already granted
        const existing = await db.rolePermission.findFirst({
          where: { roleId, permissionId: body.permissionId },
        });
        if (existing) {
          return next(
            createHttpError('Permission already granted to this role', 409, 'CONFLICT'),
          );
        }

        const rolePermission = await db.rolePermission.create({
          data: { roleId, permissionId: body.permissionId },
          include: { permission: true },
        });

        return res.status(201).json({
          success: true,
          data: rolePermission,
          meta: { correlationId: req.correlationId },
        });
      } catch (err) {
        return next(err);
      }
    },
  );

  // DELETE /roles/:id/permissions/:permissionId
  router.delete(
    '/:id/permissions/:permissionId',
    async (req: Request, res: Response, next: NextFunction) => {
      try {
        const roleId = req.params['id'];
        const permissionId = req.params['permissionId'];
        const requestingOrgId = req.headers['x-organization-id'] as
          | string
          | undefined;

        if (!roleId || !permissionId) {
          return next(
            createHttpError('Role ID and permission ID required', 400, 'BAD_REQUEST'),
          );
        }

        const role = await db.role.findUnique({ where: { id: roleId } });
        if (!role) {
          return next(createHttpError('Role not found', 404, 'NOT_FOUND'));
        }

        if (role.isSystem) {
          return next(
            createHttpError('Cannot modify system roles', 403, 'SYSTEM_ROLE'),
          );
        }

        if (requestingOrgId && role.organizationId !== requestingOrgId) {
          return next(createHttpError('Forbidden', 403, 'FORBIDDEN'));
        }

        const rolePermission = await db.rolePermission.findFirst({
          where: { roleId, permissionId },
        });
        if (!rolePermission) {
          return next(
            createHttpError('Permission grant not found', 404, 'NOT_FOUND'),
          );
        }

        await db.rolePermission.delete({ where: { id: rolePermission.id } });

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

// ─── Permissions router (standalone, no eventPublisher needed) ────────────────

export function createPermissionsRouter(): Router {
  const router = Router();
  const db = getDb();

  // GET /permissions
  router.get('/', async (_req: Request, res: Response, next: NextFunction) => {
    try {
      const permissions = await db.permission.findMany({
        orderBy: [{ resource: 'asc' }, { action: 'asc' }],
      });

      return res.status(200).json({
        success: true,
        data: permissions,
      });
    } catch (err) {
      return next(err);
    }
  });

  return router;
}
