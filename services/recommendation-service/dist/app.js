"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.createApp = createApp;
const express_1 = __importDefault(require("express"));
const cors_1 = __importDefault(require("cors"));
const helmet_1 = __importDefault(require("helmet"));
const express_rate_limit_1 = __importDefault(require("express-rate-limit"));
const shared_database_1 = require("@stayflexi/shared-database");
const shared_logger_1 = require("@stayflexi/shared-logger");
const shared_observability_1 = require("@stayflexi/shared-observability");
const correlation_1 = require("./middleware/correlation");
const auth_1 = require("./middleware/auth");
const errorHandler_1 = require("./middleware/errorHandler");
const health_1 = require("./health");
const routes_1 = require("./routes");
function createApp(config, redis, eventPublisher, logger) {
    const db = (0, shared_database_1.getPrismaClient)(config.DATABASE_URL);
    const registry = new shared_observability_1.MetricsRegistry();
    const app = (0, express_1.default)();
    app.disable('x-powered-by');
    app.set('trust proxy', 1);
    app.use((0, helmet_1.default)());
    app.use((0, cors_1.default)({
        credentials: true,
        methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
        allowedHeaders: ['Content-Type', 'Authorization', 'X-Correlation-Id', 'X-User-Id', 'X-Organization-Id', 'X-User-Role', 'X-Service-Key'],
    }));
    app.use(express_1.default.json({ limit: '2mb' }));
    app.use(correlation_1.correlationMiddleware);
    app.use((0, shared_logger_1.createRequestLogger)(logger));
    app.use((0, shared_observability_1.createHttpMetricsMiddleware)(registry));
    app.get('/metrics', (0, shared_observability_1.createMetricsHandler)(registry));
    app.use((0, express_rate_limit_1.default)({
        windowMs: config.RATE_LIMIT_WINDOW_MS,
        max: config.RATE_LIMIT_MAX_REQUESTS,
        standardHeaders: true,
        legacyHeaders: false,
        skip: (req) => req.path.startsWith('/health') || req.path === '/metrics',
    }));
    app.use((req, res, next) => {
        if (req.path.startsWith('/api/v1/'))
            return (0, auth_1.authMiddleware)(req, res, next);
        return next();
    });
    app.use((0, health_1.createHealthRouter)(db, redis));
    app.use('/api/v1/recommendations', (0, routes_1.createRecommendationRouter)(db, redis, eventPublisher, logger, config));
    app.use((_req, res) => {
        res.status(404).json({ success: false, error: { code: 'NOT_FOUND', message: 'Route not found', statusCode: 404 } });
    });
    app.use((0, errorHandler_1.createErrorHandler)(logger));
    return app;
}
//# sourceMappingURL=app.js.map