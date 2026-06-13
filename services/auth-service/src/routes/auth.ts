import { Router, Request, Response, NextFunction } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { randomUUID, createHash } from 'crypto';
import { z } from 'zod';
import { Prisma } from '@prisma/client';
import { getDb } from '../db';
import { AuthEventPublisher } from '../events';
import { createHttpError } from '../middleware';
import type { AuthServiceConfig } from '../config';

// ─── Validation schemas ────────────────────────────────────────────────────────

const registerSchema = z.object({
  email: z.string().email(),
  password: z.string().min(8),
  firstName: z.string().min(1).max(100),
  lastName: z.string().min(1).max(100),
  phone: z.string().max(20).optional(),
});

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
});

const refreshSchema = z.object({
  refreshToken: z.string().uuid(),
});

const logoutSchema = z.object({
  refreshToken: z.string().uuid(),
});

// ─── Helpers ───────────────────────────────────────────────────────────────────

function hashToken(token: string): string {
  return createHash('sha256').update(token).digest('hex');
}

function generateAccessToken(
  userId: string,
  primaryRole: string,
  organizationId: string | null,
  config: AuthServiceConfig,
): string {
  return jwt.sign(
    {
      sub: userId,
      primaryRole,
      organizationId,
    },
    config.jwtSecret,
    { expiresIn: config.jwtAccessExpiresIn } as jwt.SignOptions,
  );
}

// ─── Route factory ─────────────────────────────────────────────────────────────

export function createAuthRouter(
  config: AuthServiceConfig,
  eventPublisher: AuthEventPublisher,
): Router {
  const router = Router();
  const db = getDb();

  // POST /auth/register
  router.post(
    '/register',
    async (req: Request, res: Response, next: NextFunction) => {
      try {
        const body = registerSchema.parse(req.body);

        // Check uniqueness
        const existing = await db.user.findUnique({
          where: { email: body.email },
        });
        if (existing) {
          return next(
            createHttpError(
              'A user with this email already exists',
              409,
              'EMAIL_TAKEN',
            ),
          );
        }

        const passwordHash = await bcrypt.hash(
          body.password,
          config.bcryptRounds,
        );

        const user = await db.user.create({
          data: {
            email: body.email,
            passwordHash,
            firstName: body.firstName,
            lastName: body.lastName,
            phone: body.phone ?? null,
            primaryRole: 'FRONT_DESK',
            status: 'PENDING_VERIFICATION',
          },
        });

        // Issue tokens
        const accessToken = generateAccessToken(
          user.id,
          user.primaryRole,
          user.organizationId,
          config,
        );
        const refreshToken = randomUUID();
        const tokenHash = hashToken(refreshToken);

        const refreshExpiresAt = new Date();
        refreshExpiresAt.setDate(refreshExpiresAt.getDate() + 7);

        await db.refreshToken.create({
          data: {
            userId: user.id,
            tokenHash,
            ipAddress:
              (req.headers['x-forwarded-for'] as string | undefined) ??
              req.socket.remoteAddress ??
              null,
            userAgent: req.headers['user-agent'] ?? null,
            expiresAt: refreshExpiresAt,
          },
        });

        // Publish event (fire-and-forget)
        eventPublisher
          .userRegistered(
            user.id,
            user.email,
            user.organizationId ?? '',
            user.primaryRole,
          )
          .catch(() => undefined);

        return res.status(201).json({
          success: true,
          data: {
            userId: user.id,
            email: user.email,
            firstName: user.firstName,
            lastName: user.lastName,
            accessToken,
            refreshToken,
            expiresIn: 900,
          },
          meta: { correlationId: req.correlationId },
        });
      } catch (err) {
        return next(err);
      }
    },
  );

  // POST /auth/login
  router.post(
    '/login',
    async (req: Request, res: Response, next: NextFunction) => {
      try {
        const body = loginSchema.parse(req.body);

        const user = await db.user.findUnique({
          where: { email: body.email },
        });

        if (!user || user.deletedAt !== null) {
          return next(
            createHttpError('Invalid email or password', 401, 'INVALID_CREDENTIALS'),
          );
        }

        const passwordValid = await bcrypt.compare(
          body.password,
          user.passwordHash,
        );
        if (!passwordValid) {
          return next(
            createHttpError('Invalid email or password', 401, 'INVALID_CREDENTIALS'),
          );
        }

        if (user.status === 'SUSPENDED' || user.status === 'INACTIVE') {
          return next(
            createHttpError('Account is not active', 403, 'ACCOUNT_DISABLED'),
          );
        }

        // Update last login
        await db.user.update({
          where: { id: user.id },
          data: { lastLoginAt: new Date() },
        });

        const accessToken = generateAccessToken(
          user.id,
          user.primaryRole,
          user.organizationId,
          config,
        );
        const refreshToken = randomUUID();
        const tokenHash = hashToken(refreshToken);

        const refreshExpiresAt = new Date();
        refreshExpiresAt.setDate(refreshExpiresAt.getDate() + 7);

        const ipAddress =
          (req.headers['x-forwarded-for'] as string | undefined) ??
          req.socket.remoteAddress ??
          null;

        await db.refreshToken.create({
          data: {
            userId: user.id,
            tokenHash,
            ipAddress,
            userAgent: req.headers['user-agent'] ?? null,
            expiresAt: refreshExpiresAt,
          },
        });

        // Publish event (fire-and-forget)
        eventPublisher
          .loginSuccess(
            user.id,
            user.email,
            user.organizationId ?? '',
            ipAddress ?? '',
          )
          .catch(() => undefined);

        return res.status(200).json({
          success: true,
          data: {
            accessToken,
            refreshToken,
            expiresIn: 900,
            user: {
              id: user.id,
              email: user.email,
              firstName: user.firstName,
              lastName: user.lastName,
              primaryRole: user.primaryRole,
              status: user.status,
              organizationId: user.organizationId,
            },
          },
          meta: { correlationId: req.correlationId },
        });
      } catch (err) {
        return next(err);
      }
    },
  );

  // POST /auth/logout
  router.post(
    '/logout',
    async (req: Request, res: Response, next: NextFunction) => {
      try {
        const userId = req.headers['x-user-id'] as string | undefined;
        if (!userId) {
          return next(
            createHttpError('Missing x-user-id header', 401, 'UNAUTHORIZED'),
          );
        }

        const body = logoutSchema.parse(req.body);
        const tokenHash = hashToken(body.refreshToken);

        const token = await db.refreshToken.findFirst({
          where: {
            userId,
            tokenHash,
            revokedAt: null,
          },
        });

        if (token) {
          await db.refreshToken.update({
            where: { id: token.id },
            data: { revokedAt: new Date() },
          });
        }

        // Publish event (fire-and-forget)
        const organizationId =
          (req.headers['x-organization-id'] as string | undefined) ?? '';
        eventPublisher
          .userLoggedOut(userId, organizationId)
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

  // POST /auth/refresh
  router.post(
    '/refresh',
    async (req: Request, res: Response, next: NextFunction) => {
      try {
        const body = refreshSchema.parse(req.body);
        const tokenHash = hashToken(body.refreshToken);

        const existingToken = await db.refreshToken.findFirst({
          where: {
            tokenHash,
            revokedAt: null,
            expiresAt: { gt: new Date() },
          },
          include: { user: true },
        });

        if (!existingToken) {
          return next(
            createHttpError(
              'Invalid or expired refresh token',
              401,
              'INVALID_TOKEN',
            ),
          );
        }

        const user = existingToken.user;

        if (user.deletedAt !== null || user.status === 'SUSPENDED') {
          return next(
            createHttpError('Account is not active', 403, 'ACCOUNT_DISABLED'),
          );
        }

        // Revoke old token
        await db.refreshToken.update({
          where: { id: existingToken.id },
          data: { revokedAt: new Date() },
        });

        // Issue new token pair
        const newAccessToken = generateAccessToken(
          user.id,
          user.primaryRole,
          user.organizationId,
          config,
        );
        const newRefreshToken = randomUUID();
        const newTokenHash = hashToken(newRefreshToken);

        const refreshExpiresAt = new Date();
        refreshExpiresAt.setDate(refreshExpiresAt.getDate() + 7);

        await db.refreshToken.create({
          data: {
            userId: user.id,
            tokenHash: newTokenHash,
            ipAddress:
              (req.headers['x-forwarded-for'] as string | undefined) ??
              req.socket.remoteAddress ??
              null,
            userAgent: req.headers['user-agent'] ?? null,
            expiresAt: refreshExpiresAt,
          },
        });

        // Publish event (fire-and-forget)
        eventPublisher
          .tokenRefreshed(user.id, user.organizationId ?? '')
          .catch(() => undefined);

        return res.status(200).json({
          success: true,
          data: {
            accessToken: newAccessToken,
            refreshToken: newRefreshToken,
            expiresIn: 900,
          },
          meta: { correlationId: req.correlationId },
        });
      } catch (err) {
        return next(err);
      }
    },
  );

  // GET /auth/me
  router.get(
    '/me',
    async (req: Request, res: Response, next: NextFunction) => {
      try {
        const userId = req.headers['x-user-id'] as string | undefined;
        if (!userId) {
          return next(
            createHttpError('Missing x-user-id header', 401, 'UNAUTHORIZED'),
          );
        }

        const user = await db.user.findUnique({
          where: { id: userId },
          select: {
            id: true,
            email: true,
            firstName: true,
            lastName: true,
            phone: true,
            primaryRole: true,
            status: true,
            organizationId: true,
            emailVerifiedAt: true,
            lastLoginAt: true,
            createdAt: true,
            updatedAt: true,
            deletedAt: true,
          },
        });

        if (!user || user.deletedAt !== null) {
          return next(createHttpError('User not found', 404, 'NOT_FOUND'));
        }

        const { deletedAt: _deletedAt, ...safeUser } = user;
        void _deletedAt;

        return res.status(200).json({
          success: true,
          data: safeUser,
          meta: { correlationId: req.correlationId },
        });
      } catch (err) {
        return next(err);
      }
    },
  );

  // Handle Prisma P2002/P2025 at route level fallback
  router.use(
    (
      err: Error & { code?: string } & { statusCode?: number },
      _req: Request,
      _res: Response,
      next: NextFunction,
    ) => {
      if (err instanceof Prisma.PrismaClientKnownRequestError) {
        if (err.code === 'P2002') {
          const e = createHttpError(
            'A record with this value already exists',
            409,
            'CONFLICT',
          );
          return next(e);
        }
        if (err.code === 'P2025') {
          const e = createHttpError('Record not found', 404, 'NOT_FOUND');
          return next(e);
        }
      }
      return next(err);
    },
  );

  return router;
}
