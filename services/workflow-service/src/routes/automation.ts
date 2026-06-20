import { Router, Request, Response, NextFunction } from 'express';
import { z } from 'zod';
import { v4 as randomUUID } from 'uuid';
import { getDb } from '../db';

// AutomationRule fields from ai.prisma:
// id, organizationId, hotelId, ruleName, triggerType (AutomationTriggerType),
// conditionPayload (Json), actionPayload (Json), ruleStatus (AutomationRuleStatus),
// priority (Int), createdById, createdAt, updatedAt
//
// WorkflowExecution fields:
// id, workflowName, automationRuleId?, executionStatus, triggerSource,
// executionPayload?, resultPayload?, retryCount, idempotencyKey?, startedAt?,
// completedAt?, failureReason?, organizationId, hotelId?, createdAt, updatedAt

const TriggerTypeEnum = z.enum([
  'BOOKING_CREATED',
  'BOOKING_CANCELLED',
  'PAYMENT_COMPLETED',
  'PAYMENT_FAILED',
  'INVENTORY_LOW',
  'OCCUPANCY_THRESHOLD',
  'OTA_SYNC_FAILED',
  'HOUSEKEEPING_COMPLETED',
  'MAINTENANCE_OPENED',
  'SCHEDULED',
  'MANUAL',
]);

const RuleStatusEnum = z.enum(['ACTIVE', 'INACTIVE', 'DRAFT']);
const ExecutionStatusEnum = z.enum([
  'PENDING',
  'RUNNING',
  'COMPLETED',
  'FAILED',
  'RETRYING',
  'CANCELLED',
  'AWAITING_APPROVAL',
]);

const CreateRuleSchema = z.object({
  hotelId: z.string().uuid(),
  ruleName: z.string().min(1).max(200),
  triggerType: TriggerTypeEnum,
  conditionPayload: z.record(z.unknown()),
  actionPayload: z.record(z.unknown()),
  priority: z.number().int().optional().default(0),
});

const UpdateRuleSchema = z.object({
  ruleName: z.string().min(1).max(200).optional(),
  conditionPayload: z.record(z.unknown()).optional(),
  actionPayload: z.record(z.unknown()).optional(),
  ruleStatus: RuleStatusEnum.optional(),
  priority: z.number().int().optional(),
});

const CreateExecutionSchema = z.object({
  automationRuleId: z.string().uuid().optional(),
  hotelId: z.string().uuid().optional(),
  triggerSource: z.string().min(1).max(100),
  executionPayload: z.record(z.unknown()).optional(),
});

const router = Router();

// GET /automation/rules
router.get('/rules', async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const orgId = req.headers['x-organization-id'] as string | undefined;
    const hotelId = req.query['hotelId'] as string | undefined;
    const ruleStatus = req.query['ruleStatus'] as string | undefined;
    const page = parseInt(req.query['page'] as string ?? '1', 10);
    const limit = Math.min(parseInt(req.query['limit'] as string ?? '20', 10), 100);
    const skip = (page - 1) * limit;

    const db = getDb();

    const where = {
      ...(hotelId ? { hotelId } : {}),
      ...(orgId ? { organizationId: orgId } : {}),
      ...(ruleStatus
        ? { ruleStatus: ruleStatus as 'ACTIVE' | 'INACTIVE' | 'DRAFT' }
        : {}),
    };

    const [rules, total] = await Promise.all([
      db.automationRule.findMany({
        where,
        orderBy: { priority: 'asc' },
        skip,
        take: limit,
      }),
      db.automationRule.count({ where }),
    ]);

    res.json({ rules, pagination: { page, limit, total, totalPages: Math.ceil(total / limit) } });
  } catch (err) {
    next(err);
  }
});

// POST /automation/rules
router.post('/rules', async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const orgId = req.headers['x-organization-id'] as string | undefined ?? '';
    const userId = req.headers['x-user-id'] as string | undefined ?? 'system';
    const body = CreateRuleSchema.parse(req.body);
    const db = getDb();

    const rule = await db.automationRule.create({
      data: {
        organizationId: orgId,
        hotelId: body.hotelId,
        ruleName: body.ruleName,
        triggerType: body.triggerType,
        ruleStatus: 'INACTIVE',
        conditionPayload: body.conditionPayload as any,
        actionPayload: body.actionPayload as any,
        priority: body.priority,
        createdById: userId,
      },
    });

    res.status(201).json({ rule });
  } catch (err) {
    next(err);
  }
});

// GET /automation/rules/:id
router.get('/rules/:id', async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const orgId = req.headers['x-organization-id'] as string | undefined;
    const db = getDb();

    const rule = await db.automationRule.findUnique({
      where: { id: req.params['id'] },
    });

    if (!rule) {
      res.status(404).json({ error: 'Automation rule not found' });
      return;
    }

    if (orgId && rule.organizationId !== orgId) {
      res.status(403).json({ error: 'Forbidden' });
      return;
    }

    res.json({ rule });
  } catch (err) {
    next(err);
  }
});

// PUT /automation/rules/:id
router.put('/rules/:id', async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const orgId = req.headers['x-organization-id'] as string | undefined;
    const body = UpdateRuleSchema.parse(req.body);
    const db = getDb();

    const existing = await db.automationRule.findUnique({ where: { id: req.params['id'] } });
    if (!existing) {
      res.status(404).json({ error: 'Automation rule not found' });
      return;
    }

    if (orgId && existing.organizationId !== orgId) {
      res.status(403).json({ error: 'Forbidden' });
      return;
    }

    const rule = await db.automationRule.update({
      where: { id: req.params['id'] },
      data: {
        ...(body.ruleName !== undefined && { ruleName: body.ruleName }),
        ...(body.conditionPayload !== undefined && { conditionPayload: body.conditionPayload as any }),
        ...(body.actionPayload !== undefined && { actionPayload: body.actionPayload as any }),
        ...(body.ruleStatus !== undefined && { ruleStatus: body.ruleStatus }),
        ...(body.priority !== undefined && { priority: body.priority }),
      },
    });

    res.json({ rule });
  } catch (err) {
    next(err);
  }
});

// DELETE /automation/rules/:id
router.delete(
  '/rules/:id',
  async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const orgId = req.headers['x-organization-id'] as string | undefined;
      const db = getDb();

      const existing = await db.automationRule.findUnique({ where: { id: req.params['id'] } });
      if (!existing) {
        res.status(404).json({ error: 'Automation rule not found' });
        return;
      }

      if (orgId && existing.organizationId !== orgId) {
        res.status(403).json({ error: 'Forbidden' });
        return;
      }

      await db.automationRule.delete({ where: { id: req.params['id'] } });
      res.status(204).send();
    } catch (err) {
      next(err);
    }
  }
);

// PATCH /automation/rules/:id/activate
router.patch(
  '/rules/:id/activate',
  async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const orgId = req.headers['x-organization-id'] as string | undefined;
      const db = getDb();

      const existing = await db.automationRule.findUnique({ where: { id: req.params['id'] } });
      if (!existing) {
        res.status(404).json({ error: 'Automation rule not found' });
        return;
      }

      if (orgId && existing.organizationId !== orgId) {
        res.status(403).json({ error: 'Forbidden' });
        return;
      }

      const rule = await db.automationRule.update({
        where: { id: req.params['id'] },
        data: { ruleStatus: 'ACTIVE' },
      });

      res.json({ rule });
    } catch (err) {
      next(err);
    }
  }
);

// PATCH /automation/rules/:id/deactivate
router.patch(
  '/rules/:id/deactivate',
  async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const orgId = req.headers['x-organization-id'] as string | undefined;
      const db = getDb();

      const existing = await db.automationRule.findUnique({ where: { id: req.params['id'] } });
      if (!existing) {
        res.status(404).json({ error: 'Automation rule not found' });
        return;
      }

      if (orgId && existing.organizationId !== orgId) {
        res.status(403).json({ error: 'Forbidden' });
        return;
      }

      const rule = await db.automationRule.update({
        where: { id: req.params['id'] },
        data: { ruleStatus: 'INACTIVE' },
      });

      res.json({ rule });
    } catch (err) {
      next(err);
    }
  }
);

// GET /automation/executions
router.get(
  '/executions',
  async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const orgId = req.headers['x-organization-id'] as string | undefined;
      const automationRuleId = req.query['automationRuleId'] as string | undefined;
      const executionStatus = req.query['executionStatus'] as string | undefined;
      const page = parseInt(req.query['page'] as string ?? '1', 10);
      const limit = Math.min(parseInt(req.query['limit'] as string ?? '20', 10), 100);
      const skip = (page - 1) * limit;

      const db = getDb();

      const where = {
        ...(orgId ? { organizationId: orgId } : {}),
        ...(automationRuleId ? { automationRuleId } : {}),
        ...(executionStatus
          ? {
              executionStatus: executionStatus as
                | 'PENDING'
                | 'RUNNING'
                | 'COMPLETED'
                | 'FAILED'
                | 'RETRYING'
                | 'CANCELLED'
                | 'AWAITING_APPROVAL',
            }
          : {}),
      };

      const [executions, total] = await Promise.all([
        db.workflowExecution.findMany({
          where,
          orderBy: { createdAt: 'desc' },
          skip,
          take: limit,
        }),
        db.workflowExecution.count({ where }),
      ]);

      res.json({
        executions,
        pagination: { page, limit, total, totalPages: Math.ceil(total / limit) },
      });
    } catch (err) {
      next(err);
    }
  }
);

// POST /automation/executions
router.post(
  '/executions',
  async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const orgId = req.headers['x-organization-id'] as string | undefined ?? '';
      const body = CreateExecutionSchema.parse(req.body);
      const db = getDb();

      const execution = await db.workflowExecution.create({
        data: {
          workflowName: 'manual-trigger',
          automationRuleId: body.automationRuleId ?? null,
          executionStatus: 'COMPLETED',
          triggerSource: body.triggerSource,
          executionPayload: (body.executionPayload as any) ?? null,
          resultPayload: { status: 'completed', message: 'Manual execution completed' } as any,
          retryCount: 0,
          idempotencyKey: randomUUID(),
          startedAt: new Date(),
          completedAt: new Date(),
          organizationId: orgId,
          hotelId: body.hotelId ?? null,
        },
      });

      res.status(201).json({ execution });
    } catch (err) {
      next(err);
    }
  }
);

export default router;
