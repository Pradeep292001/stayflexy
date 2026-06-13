import { Router, Request, Response, NextFunction } from 'express';
import { z } from 'zod';
import { getDb } from '../db';

// UserSession fields from security.prisma:
// id, userId, organizationId?, deviceId, ipAddress, userAgent,
// refreshTokenHash, sessionStatus (SessionStatus), lastActivityAt,
// expiresAt, createdAt, updatedAt
//
// SecurityEvent fields:
// id, organizationId?, hotelId?, userId?, eventType (SecurityEventType),
// severity (SecuritySeverity), ipAddress?, userAgent?, metadata?, detectedAt

const SessionStatusEnum = z.enum(['ACTIVE', 'REVOKED', 'EXPIRED', 'LOGGED_OUT']);
const SecurityEventTypeEnum = z.enum([
  'LOGIN_SUCCESS',
  'LOGIN_FAILED',
  'TOKEN_REVOKED',
  'SUSPICIOUS_ACTIVITY',
  'BRUTE_FORCE_DETECTED',
  'SESSION_HIJACK_ATTEMPT',
  'UNAUTHORIZED_ACCESS',
  'DATA_EXPORT_REQUESTED',
  'ADMIN_ACTION',
  'RATE_LIMIT_EXCEEDED',
  'MFA_CHALLENGE',
  'PERMISSION_DENIED',
]);
const SeverityEnum = z.enum(['LOW', 'MEDIUM', 'HIGH', 'CRITICAL']);

const RevokeSessionSchema = z.object({
  sessionId: z.string().uuid(),
});

const router = Router();

// GET /security/sessions
router.get('/sessions', async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const orgId = req.headers['x-organization-id'] as string | undefined;
    const userId = req.query['userId'] as string | undefined;
    const sessionStatus = req.query['sessionStatus'] as string | undefined;
    const page = parseInt(req.query['page'] as string ?? '1', 10);
    const limit = Math.min(parseInt(req.query['limit'] as string ?? '20', 10), 100);
    const skip = (page - 1) * limit;

    const db = getDb();

    const where = {
      ...(orgId ? { organizationId: orgId } : {}),
      ...(userId ? { userId } : {}),
      ...(sessionStatus
        ? {
            sessionStatus: sessionStatus as 'ACTIVE' | 'REVOKED' | 'EXPIRED' | 'LOGGED_OUT',
          }
        : {}),
    };

    const [sessions, total] = await Promise.all([
      db.userSession.findMany({
        where,
        orderBy: { lastActivityAt: 'desc' },
        skip,
        take: limit,
        select: {
          id: true,
          userId: true,
          organizationId: true,
          deviceId: true,
          ipAddress: true,
          userAgent: true,
          sessionStatus: true,
          lastActivityAt: true,
          expiresAt: true,
          createdAt: true,
          // omit refreshTokenHash for security
        },
      }),
      db.userSession.count({ where }),
    ]);

    res.json({
      sessions,
      pagination: { page, limit, total, totalPages: Math.ceil(total / limit) },
    });
  } catch (err) {
    next(err);
  }
});

// POST /security/revoke
router.post('/revoke', async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const orgId = req.headers['x-organization-id'] as string | undefined;
    const body = RevokeSessionSchema.parse(req.body);
    const db = getDb();

    const session = await db.userSession.findUnique({ where: { id: body.sessionId } });

    if (!session) {
      res.status(404).json({ error: 'Session not found' });
      return;
    }

    if (orgId && session.organizationId !== orgId) {
      res.status(403).json({ error: 'Forbidden: session belongs to a different organization' });
      return;
    }

    await db.userSession.update({
      where: { id: body.sessionId },
      data: { sessionStatus: 'REVOKED' },
    });

    res.json({ revoked: true, sessionId: body.sessionId });
  } catch (err) {
    next(err);
  }
});

// GET /security/activity
router.get('/activity', async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const orgId = req.headers['x-organization-id'] as string | undefined;
    const eventType = req.query['eventType'] as string | undefined;
    const severity = req.query['severity'] as string | undefined;
    const page = parseInt(req.query['page'] as string ?? '1', 10);
    const limit = Math.min(parseInt(req.query['limit'] as string ?? '20', 10), 100);
    const skip = (page - 1) * limit;

    const db = getDb();

    const where = {
      ...(orgId ? { organizationId: orgId } : {}),
      ...(eventType
        ? {
            eventType: eventType as
              | 'LOGIN_SUCCESS'
              | 'LOGIN_FAILED'
              | 'TOKEN_REVOKED'
              | 'SUSPICIOUS_ACTIVITY'
              | 'BRUTE_FORCE_DETECTED'
              | 'SESSION_HIJACK_ATTEMPT'
              | 'UNAUTHORIZED_ACCESS'
              | 'DATA_EXPORT_REQUESTED'
              | 'ADMIN_ACTION'
              | 'RATE_LIMIT_EXCEEDED'
              | 'MFA_CHALLENGE'
              | 'PERMISSION_DENIED',
          }
        : {}),
      ...(severity
        ? { severity: severity as 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL' }
        : {}),
    };

    const [events, total] = await Promise.all([
      db.securityEvent.findMany({
        where,
        orderBy: { detectedAt: 'desc' },
        skip,
        take: limit,
      }),
      db.securityEvent.count({ where }),
    ]);

    res.json({
      events,
      pagination: { page, limit, total, totalPages: Math.ceil(total / limit) },
    });
  } catch (err) {
    next(err);
  }
});

// Unused but exported for type-safety reference
export { SessionStatusEnum, SecurityEventTypeEnum, SeverityEnum };
export default router;
