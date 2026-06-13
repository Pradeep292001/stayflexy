import { Router, Request, Response, NextFunction } from 'express';
import { z } from 'zod';
import { getDb } from '../db';

// ComplianceRequest fields from security.prisma:
// id, organizationId, requestType (ComplianceRequestType),
// requestStatus (ComplianceRequestStatus), requestedBy, subjectUserId,
// notes?, resultPayload?, processedAt?, createdAt, updatedAt

// Retention schedule in days (compliance constants)
const RETENTION_SCHEDULE = {
  FINANCIAL_RECORDS: 2555,   // 7 years
  BOOKING_RECORDS: 1825,     // 5 years
  AUDIT_LOGS: 3650,          // 10 years
  SECURITY_EVENTS: 365,      // 1 year
  GENERAL_USER_DATA: 365,    // 1 year
} as const;

const ExportRequestSchema = z.object({
  subjectUserId: z.string().uuid(),
  notes: z.string().max(2000).optional(),
});

const DeleteRequestSchema = z.object({
  subjectUserId: z.string().uuid(),
  notes: z.string().max(2000).optional(),
});

const router = Router();

// GET /compliance/audit-retention
router.get(
  '/audit-retention',
  (_req: Request, res: Response): void => {
    const now = new Date();

    const schedule = Object.entries(RETENTION_SCHEDULE).map(([key, days]) => {
      const deleteBefore = new Date(now);
      deleteBefore.setDate(deleteBefore.getDate() - days);
      return {
        recordType: key,
        retentionDays: days,
        deleteRecordsBefore: deleteBefore.toISOString().split('T')[0] ?? '',
      };
    });

    res.json({ retentionSchedule: schedule });
  }
);

// POST /compliance/export
router.post('/export', async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const orgId = req.headers['x-organization-id'] as string | undefined ?? '';
    const userId = req.headers['x-user-id'] as string | undefined ?? 'system';
    const body = ExportRequestSchema.parse(req.body);
    const db = getDb();

    // Check for existing PENDING/PROCESSING request for this subject
    const existing = await db.complianceRequest.findFirst({
      where: {
        organizationId: orgId,
        subjectUserId: body.subjectUserId,
        requestType: 'DATA_EXPORT',
        requestStatus: { in: ['PENDING', 'PROCESSING'] },
      },
    });

    if (existing) {
      res.status(409).json({
        error: 'A DATA_EXPORT request is already pending or processing for this user',
        existingRequestId: existing.id,
      });
      return;
    }

    const request = await db.complianceRequest.create({
      data: {
        organizationId: orgId,
        requestType: 'DATA_EXPORT',
        requestStatus: 'PENDING',
        requestedBy: userId,
        subjectUserId: body.subjectUserId,
        notes: body.notes ?? null,
      },
    });

    res.status(201).json({ request });
  } catch (err) {
    next(err);
  }
});

// POST /compliance/delete-request
router.post(
  '/delete-request',
  async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const orgId = req.headers['x-organization-id'] as string | undefined ?? '';
      const userId = req.headers['x-user-id'] as string | undefined ?? 'system';
      const body = DeleteRequestSchema.parse(req.body);
      const db = getDb();

      // Check for existing PENDING/PROCESSING deletion request for this subject
      const existing = await db.complianceRequest.findFirst({
        where: {
          organizationId: orgId,
          subjectUserId: body.subjectUserId,
          requestType: 'DATA_DELETION',
          requestStatus: { in: ['PENDING', 'PROCESSING'] },
        },
      });

      if (existing) {
        res.status(409).json({
          error: 'A DATA_DELETION request is already pending or processing for this user',
          existingRequestId: existing.id,
        });
        return;
      }

      const request = await db.complianceRequest.create({
        data: {
          organizationId: orgId,
          requestType: 'DATA_DELETION',
          requestStatus: 'PENDING',
          requestedBy: userId,
          subjectUserId: body.subjectUserId,
          notes: body.notes ?? null,
        },
      });

      res.status(201).json({ request });
    } catch (err) {
      next(err);
    }
  }
);

export default router;
