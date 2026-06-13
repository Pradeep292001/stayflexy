import { Router, Request, Response, NextFunction } from 'express';
import { z } from 'zod';
import { getDb } from '../db';

// AI models from ai.prisma:
// OperationalInsight: id, organizationId, hotelId, insightType (InsightType),
//   insightPayload (Json), severity (InsightSeverity), generatedAt
// Recommendation: id, organizationId, hotelId, recommendationType,
//   recommendationPayload, confidenceScore (Decimal), recommendationStatus,
//   explanation?, expiresAt?, generatedAt, updatedAt
// AnomalyDetection: id, organizationId, hotelId, anomalyType (AnomalyType),
//   anomalyPayload, riskScore (Decimal), detectedAt
// WorkflowExecution: organizationId, hotelId?, executionStatus, createdAt

const InsightsQuerySchema = z.object({
  hotelId: z.string().min(1),
  type: z.string().optional(),
  page: z.coerce.number().int().positive().default(1),
  limit: z.coerce.number().int().positive().max(100).default(20),
});

const ForecastingQuerySchema = z.object({
  hotelId: z.string().min(1),
  horizon: z.coerce.number().int().positive().max(90).default(7),
});

const RecommendationsQuerySchema = z.object({
  hotelId: z.string().min(1),
  type: z.string().optional(),
});

const AnomaliesQuerySchema = z.object({
  hotelId: z.string().min(1),
  severity: z.string().optional(),
});

const WorkflowsQuerySchema = z.object({
  organizationId: z.string().optional(),
  page: z.coerce.number().int().positive().default(1),
  limit: z.coerce.number().int().positive().max(100).default(20),
});

function addDays(date: Date, n: number): Date {
  const d = new Date(date);
  d.setDate(d.getDate() + n);
  return d;
}

function toDateStr(date: Date): string {
  return date.toISOString().split('T')[0] ?? '';
}

const router = Router();

// GET /intelligence/insights
router.get(
  '/insights',
  async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const query = InsightsQuerySchema.parse({
        hotelId: req.query['hotelId'],
        type: req.query['type'],
        page: req.query['page'],
        limit: req.query['limit'],
      });

      const skip = (query.page - 1) * query.limit;
      const db = getDb();

      const where = {
        hotelId: query.hotelId,
        ...(query.type
          ? {
              insightType: query.type as
                | 'OCCUPANCY_TREND'
                | 'BOOKING_PATTERN'
                | 'CANCELLATION_SPIKE'
                | 'REVENUE_ANOMALY'
                | 'OPERATIONAL_BOTTLENECK'
                | 'STAFF_WORKLOAD'
                | 'PRICING_EFFECTIVENESS',
            }
          : {}),
      };

      const [insights, total] = await Promise.all([
        db.operationalInsight.findMany({
          where,
          orderBy: { generatedAt: 'desc' },
          skip,
          take: query.limit,
        }),
        db.operationalInsight.count({ where }),
      ]);

      res.json({
        insights,
        pagination: {
          page: query.page,
          limit: query.limit,
          total,
          totalPages: Math.ceil(total / query.limit),
        },
      });
    } catch (err) {
      next(err);
    }
  }
);

// GET /intelligence/forecasting
router.get(
  '/forecasting',
  async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const query = ForecastingQuerySchema.parse({
        hotelId: req.query['hotelId'],
        horizon: req.query['horizon'],
      });

      const db = getDb();
      const thirtyDaysAgo = addDays(new Date(), -30);

      const recentBookings = await db.booking.findMany({
        where: {
          hotelId: query.hotelId,
          createdAt: { gte: thirtyDaysAgo },
          status: { not: 'CANCELLED' },
          deletedAt: null,
        },
        select: { finalAmount: true, createdAt: true },
      });

      // Daily revenue averages
      const dailyTotals: Record<string, number> = {};
      for (const b of recentBookings) {
        const dateKey = toDateStr(b.createdAt);
        dailyTotals[dateKey] = (dailyTotals[dateKey] ?? 0) + b.finalAmount.toNumber();
      }

      const days = Object.keys(dailyTotals);
      const avgDailyRevenue =
        days.length > 0
          ? Object.values(dailyTotals).reduce((a, v) => a + v, 0) / days.length
          : 0;

      const forecast: Array<{ date: string; estimatedRevenue: number; confidence: number }> = [];
      const today = new Date();

      for (let i = 1; i <= query.horizon; i++) {
        const futureDate = addDays(today, i);
        const estimatedRevenue = avgDailyRevenue * Math.pow(1.02, i / 30);
        const confidence = Math.max(0.3, 0.9 - i * 0.02);
        forecast.push({
          date: toDateStr(futureDate),
          estimatedRevenue: Math.round(estimatedRevenue * 100) / 100,
          confidence: Math.round(confidence * 100) / 100,
        });
      }

      res.json({
        hotelId: query.hotelId,
        horizon: query.horizon,
        basedOnDays: days.length,
        avgDailyRevenue: Math.round(avgDailyRevenue * 100) / 100,
        forecast,
      });
    } catch (err) {
      next(err);
    }
  }
);

// GET /ai/recommendations
router.get(
  '/recommendations',
  async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const query = RecommendationsQuerySchema.parse({
        hotelId: req.query['hotelId'],
        type: req.query['type'],
      });

      const db = getDb();

      const recommendations = await db.recommendation.findMany({
        where: {
          hotelId: query.hotelId,
          ...(query.type
            ? {
                recommendationType: query.type as
                  | 'ROOM_UPGRADE'
                  | 'PRICING_ADJUSTMENT'
                  | 'OCCUPANCY_OPTIMIZATION'
                  | 'OTA_PERFORMANCE'
                  | 'STAFFING_ADJUSTMENT'
                  | 'MAINTENANCE_PRIORITY'
                  | 'UPSELL_OPPORTUNITY',
              }
            : {}),
          recommendationStatus: 'PENDING',
        },
        orderBy: { confidenceScore: 'desc' },
      });

      const serialized = recommendations.map((r) => ({
        ...r,
        confidenceScore: r.confidenceScore.toNumber(),
      }));

      res.json({ recommendations: serialized });
    } catch (err) {
      next(err);
    }
  }
);

// GET /ai/anomalies
router.get(
  '/anomalies',
  async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const query = AnomaliesQuerySchema.parse({
        hotelId: req.query['hotelId'],
        severity: req.query['severity'],
      });

      const db = getDb();

      // AnomalyDetection has riskScore, not severity — filter by severity range
      const where: Record<string, unknown> = {
        hotelId: query.hotelId,
      };

      if (query.severity === 'CRITICAL') {
        where['riskScore'] = { gte: 0.7 };
      } else if (query.severity === 'WARNING') {
        where['riskScore'] = { gte: 0.4, lt: 0.7 };
      } else if (query.severity === 'INFO') {
        where['riskScore'] = { lt: 0.4 };
      }

      const anomalies = await db.anomalyDetection.findMany({
        where,
        orderBy: { detectedAt: 'desc' },
        take: 50,
      });

      const serialized = anomalies.map((a) => ({
        ...a,
        riskScore: a.riskScore.toNumber(),
        severity:
          a.riskScore.toNumber() >= 0.7
            ? 'CRITICAL'
            : a.riskScore.toNumber() >= 0.4
            ? 'WARNING'
            : 'INFO',
      }));

      res.json({ anomalies: serialized });
    } catch (err) {
      next(err);
    }
  }
);

// GET /ai/workflows
router.get(
  '/workflows',
  async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const orgId =
        (req.query['organizationId'] as string | undefined) ??
        (req.headers['x-organization-id'] as string | undefined);
      const query = WorkflowsQuerySchema.parse({
        organizationId: orgId,
        page: req.query['page'],
        limit: req.query['limit'],
      });

      const skip = (query.page - 1) * query.limit;
      const db = getDb();

      const where = {
        ...(query.organizationId ? { organizationId: query.organizationId } : {}),
      };

      const [workflows, total] = await Promise.all([
        db.workflowExecution.findMany({
          where,
          orderBy: { createdAt: 'desc' },
          skip,
          take: query.limit,
        }),
        db.workflowExecution.count({ where }),
      ]);

      res.json({
        workflows,
        pagination: {
          page: query.page,
          limit: query.limit,
          total,
          totalPages: Math.ceil(total / query.limit),
        },
      });
    } catch (err) {
      next(err);
    }
  }
);

export default router;
