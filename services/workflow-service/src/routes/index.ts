import { Router, Request, Response, NextFunction } from 'express';
import { getDb } from '../db';
import automationRouter from './automation';
import securityRouter from './security';
import complianceRouter from './compliance';
import drRouter from './disaster-recovery';
import intelligenceRouter from './intelligence';

export function createWorkflowRouter(): Router {
  const router = Router();

  // Automation rules and executions: /automation/rules, /automation/executions
  router.use('/automation', automationRouter);

  // Security: /security/sessions, /security/revoke, /security/activity
  router.use('/security', securityRouter);

  // Compliance: /compliance/audit-retention, /compliance/export, /compliance/delete-request
  router.use('/compliance', complianceRouter);

  // Disaster recovery: /disaster-recovery/backups, /disaster-recovery/status
  router.use('/disaster-recovery', drRouter);

  // Resilience failover: POST /resilience/failover
  router.post(
    '/resilience/failover',
    async (req: Request, res: Response, next: NextFunction): Promise<void> => {
      // Delegate to the handler defined in disaster-recovery router (/failover)
      req.url = '/failover';
      drRouter(req, res, next);
    }
  );

  // Resilience health: GET /resilience/health
  router.get(
    '/resilience/health',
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

  // AI/ML intelligence: /intelligence/insights, /intelligence/forecasting,
  //   /ai/recommendations, /ai/anomalies, /ai/workflows
  router.use('/intelligence', intelligenceRouter);
  router.use('/ai', intelligenceRouter);

  return router;
}
