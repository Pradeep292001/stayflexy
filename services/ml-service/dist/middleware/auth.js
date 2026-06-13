"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.authMiddleware = authMiddleware;
exports.requireRole = requireRole;
const shared_errors_1 = require("@stayflexi/shared-errors");
function authMiddleware(req, res, next) {
    const userId = req.headers['x-user-id'];
    const organizationId = req.headers['x-organization-id'];
    const userRole = req.headers['x-user-role'];
    const correlationId = req.headers['x-correlation-id'];
    const serviceKey = req.headers['x-service-key'];
    const configuredServiceKey = process.env['SERVICE_KEY'];
    if (serviceKey && configuredServiceKey && serviceKey === configuredServiceKey) {
        req.user = {
            userId: 'service',
            organizationId: organizationId ? String(organizationId) : null,
            primaryRole: 'SERVICE',
            correlationId: String(correlationId ?? ''),
            isServiceCall: true,
        };
        next();
        return;
    }
    if (!userId || !organizationId) {
        const err = new shared_errors_1.UnauthorizedError('Missing authentication headers');
        res.status(err.statusCode).json({ success: false, error: { code: err.code, message: err.message, statusCode: err.statusCode } });
        return;
    }
    req.user = {
        userId: String(userId),
        organizationId: String(organizationId),
        primaryRole: String(userRole ?? 'FRONT_DESK'),
        correlationId: String(correlationId ?? ''),
        isServiceCall: false,
    };
    next();
}
function requireRole(...roles) {
    return (req, res, next) => {
        if (!req.user) {
            const err = new shared_errors_1.UnauthorizedError('Authentication required');
            res.status(err.statusCode).json({ success: false, error: { code: err.code, message: err.message, statusCode: err.statusCode } });
            return;
        }
        if (!roles.includes(req.user.primaryRole)) {
            const err = new shared_errors_1.ForbiddenError(`Insufficient permissions. Required: ${roles.join(' or ')}`);
            res.status(err.statusCode).json({ success: false, error: { code: err.code, message: err.message, statusCode: err.statusCode } });
            return;
        }
        next();
    };
}
//# sourceMappingURL=auth.js.map