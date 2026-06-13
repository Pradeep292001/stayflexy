import { Router, Request, Response, NextFunction } from 'express';
import { z } from 'zod';
import { getDb } from '../db';

// BackupSnapshot fields from security.prisma:
// id, backupType (BackupType), backupStatus (BackupStatus),
// storageLocation, sizeBytes (BigInt?), checksum?, startedAt, completedAt?,
// retentionUntil, metadata?, createdAt
//
// RecoveryExecution fields:
// id, recoveryType (RecoveryType), recoveryStatus (RecoveryStatus),
// backupSnapshotId?, startedAt, completedAt?, executionLogs?,
// metadata?, initiatedBy?, createdAt, updatedAt

const BackupTypeEnum = z.enum(['DATABASE', 'REDIS_SNAPSHOT', 'QUEUE_STATE', 'FULL']);
const RecoveryTypeEnum = z.enum([
  'DATABASE_RESTORE',
  'CACHE_WARMUP',
  'QUEUE_REPLAY',
  'FULL_RECOVERY',
]);

const CreateBackupSchema = z.object({
  backupType: BackupTypeEnum,
  storageLocation: z.string().min(1).max(500),
  retentionUntil: z.string().datetime(),
});

const CreateFailoverSchema = z.object({
  recoveryType: RecoveryTypeEnum,
  backupSnapshotId: z.string().uuid().optional(),
});

const router = Router();

// GET /disaster-recovery/backups
router.get(
  '/backups',
  async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const backupType = req.query['backupType'] as string | undefined;
      const backupStatus = req.query['backupStatus'] as string | undefined;
      const page = parseInt(req.query['page'] as string ?? '1', 10);
      const limit = Math.min(parseInt(req.query['limit'] as string ?? '20', 10), 100);
      const skip = (page - 1) * limit;

      const db = getDb();

      const where = {
        ...(backupType
          ? {
              backupType: backupType as
                | 'DATABASE'
                | 'REDIS_SNAPSHOT'
                | 'QUEUE_STATE'
                | 'FULL',
            }
          : {}),
        ...(backupStatus
          ? {
              backupStatus: backupStatus as
                | 'PENDING'
                | 'RUNNING'
                | 'COMPLETED'
                | 'FAILED'
                | 'VERIFIED'
                | 'CORRUPTED',
            }
          : {}),
      };

      const [backups, total] = await Promise.all([
        db.backupSnapshot.findMany({
          where,
          orderBy: { startedAt: 'desc' },
          skip,
          take: limit,
        }),
        db.backupSnapshot.count({ where }),
      ]);

      // sizeBytes is BigInt — serialize as string
      const serialized = backups.map((b) => ({
        ...b,
        sizeBytes: b.sizeBytes != null ? b.sizeBytes.toString() : null,
      }));

      res.json({
        backups: serialized,
        pagination: { page, limit, total, totalPages: Math.ceil(total / limit) },
      });
    } catch (err) {
      next(err);
    }
  }
);

// POST /disaster-recovery/backups
router.post(
  '/backups',
  async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const body = CreateBackupSchema.parse(req.body);
      const db = getDb();

      const backup = await db.backupSnapshot.create({
        data: {
          backupType: body.backupType,
          backupStatus: 'RUNNING',
          storageLocation: body.storageLocation,
          retentionUntil: new Date(body.retentionUntil),
        },
      });

      res.status(201).json({
        backup: {
          ...backup,
          sizeBytes: backup.sizeBytes != null ? backup.sizeBytes.toString() : null,
        },
      });
    } catch (err) {
      next(err);
    }
  }
);

// GET /disaster-recovery/status
router.get(
  '/status',
  async (_req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const db = getDb();

      const [running, last] = await Promise.all([
        db.recoveryExecution.findFirst({
          where: { recoveryStatus: 'RUNNING' },
          orderBy: { startedAt: 'desc' },
        }),
        db.recoveryExecution.findFirst({
          orderBy: { startedAt: 'desc' },
        }),
      ]);

      res.json({
        activeRecovery: running ?? null,
        lastRecovery: last ?? null,
      });
    } catch (err) {
      next(err);
    }
  }
);

// POST /resilience/failover
router.post(
  '/failover',
  async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const userId = req.headers['x-user-id'] as string | undefined;
      const body = CreateFailoverSchema.parse(req.body);
      const db = getDb();

      // Check for active recovery
      const activeRecovery = await db.recoveryExecution.findFirst({
        where: { recoveryStatus: 'RUNNING' },
      });

      if (activeRecovery) {
        res.status(409).json({
          error: 'A recovery is already in progress',
          code: 'RECOVERY_IN_PROGRESS',
          activeRecoveryId: activeRecovery.id,
        });
        return;
      }

      const execution = await db.recoveryExecution.create({
        data: {
          recoveryType: body.recoveryType,
          recoveryStatus: 'PENDING',
          backupSnapshotId: body.backupSnapshotId ?? null,
          initiatedBy: userId ?? null,
        },
      });

      res.status(202).json({ execution });
    } catch (err) {
      next(err);
    }
  }
);

// GET /resilience/health
router.get(
  '/resilience-health',
  async (_req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const db = getDb();
      const components: Array<{ name: string; status: string }> = [];
      let overall = 'healthy';

      try {
        await db.$queryRaw`SELECT 1 AS ok`;
        components.push({ name: 'database', status: 'healthy' });
      } catch {
        components.push({ name: 'database', status: 'unhealthy' });
        overall = 'degraded';
      }

      res.json({ overall, components });
    } catch (err) {
      next(err);
    }
  }
);

export default router;
