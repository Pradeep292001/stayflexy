import { Router, Request, Response, NextFunction } from 'express';
import { z } from 'zod';
import { getDb } from '../db';

// NotificationTemplate fields from system.prisma:
// id, templateName (unique), templateType (NotificationType), subjectTemplate?,
// bodyTemplate, variables (String[]), isActive, createdAt, updatedAt

const NotificationTypeEnum = z.enum(['EMAIL', 'SMS', 'WHATSAPP', 'IN_APP', 'PUSH']);

const CreateTemplateSchema = z.object({
  templateName: z.string().min(1).max(100),
  templateType: NotificationTypeEnum,
  subjectTemplate: z.string().max(500).optional(),
  bodyTemplate: z.string().min(1),
  variables: z.array(z.string()).optional().default([]),
});

const UpdateTemplateSchema = z.object({
  templateName: z.string().min(1).max(100).optional(),
  templateType: NotificationTypeEnum.optional(),
  subjectTemplate: z.string().max(500).optional().nullable(),
  bodyTemplate: z.string().min(1).optional(),
  variables: z.array(z.string()).optional(),
  isActive: z.boolean().optional(),
});

const router = Router();

// GET /notifications/templates
router.get('/', async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const templateType = req.query['type'] as string | undefined;

    const db = getDb();

    const templates = await db.notificationTemplate.findMany({
      where: {
        ...(templateType
          ? {
              templateType: templateType as
                | 'EMAIL'
                | 'SMS'
                | 'WHATSAPP'
                | 'IN_APP'
                | 'PUSH',
            }
          : {}),
        isActive: true,
      },
      orderBy: { templateName: 'asc' },
    });

    res.json({ templates });
  } catch (err) {
    next(err);
  }
});

// POST /notifications/templates
router.post('/', async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const body = CreateTemplateSchema.parse(req.body);
    const db = getDb();

    const template = await db.notificationTemplate.create({
      data: {
        templateName: body.templateName,
        templateType: body.templateType,
        subjectTemplate: body.subjectTemplate ?? null,
        bodyTemplate: body.bodyTemplate,
        variables: body.variables,
      },
    });

    res.status(201).json({ template });
  } catch (err) {
    next(err);
  }
});

// GET /notifications/templates/:id
router.get('/:id', async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const db = getDb();

    const template = await db.notificationTemplate.findUnique({
      where: { id: req.params['id'] },
    });

    if (!template) {
      res.status(404).json({ error: 'Template not found' });
      return;
    }

    res.json({ template });
  } catch (err) {
    next(err);
  }
});

// PUT /notifications/templates/:id
router.put('/:id', async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const body = UpdateTemplateSchema.parse(req.body);
    const db = getDb();

    const existing = await db.notificationTemplate.findUnique({
      where: { id: req.params['id'] },
    });

    if (!existing) {
      res.status(404).json({ error: 'Template not found' });
      return;
    }

    const template = await db.notificationTemplate.update({
      where: { id: req.params['id'] },
      data: {
        ...(body.templateName !== undefined && { templateName: body.templateName }),
        ...(body.templateType !== undefined && { templateType: body.templateType }),
        ...(body.subjectTemplate !== undefined && { subjectTemplate: body.subjectTemplate }),
        ...(body.bodyTemplate !== undefined && { bodyTemplate: body.bodyTemplate }),
        ...(body.variables !== undefined && { variables: body.variables }),
        ...(body.isActive !== undefined && { isActive: body.isActive }),
      },
    });

    res.json({ template });
  } catch (err) {
    next(err);
  }
});

export default router;
