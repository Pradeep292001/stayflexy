"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.createHealthRouter = createHealthRouter;
const express_1 = require("express");
function createHealthRouter(db, redis) {
    const router = (0, express_1.Router)();
    router.get('/health/live', (_req, res) => {
        res.json({ status: 'ok', service: 'recommendation-service', uptime: process.uptime() });
    });
    router.get('/health/ready', async (_req, res) => {
        const checks = {};
        let healthy = true;
        try {
            await db.$queryRaw `SELECT 1`;
            checks['database'] = 'ok';
        }
        catch {
            checks['database'] = 'error';
            healthy = false;
        }
        try {
            await redis.ping();
            checks['redis'] = 'ok';
        }
        catch {
            checks['redis'] = 'error';
            healthy = false;
        }
        res.status(healthy ? 200 : 503).json({ status: healthy ? 'ok' : 'not-ready', checks });
    });
    return router;
}
//# sourceMappingURL=health.js.map