"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.loadForecastingConfig = loadForecastingConfig;
const zod_1 = require("zod");
const shared_config_1 = require("@stayflexi/shared-config");
const forecastingConfigSchema = shared_config_1.baseServiceConfigSchema.extend({
    PORT: zod_1.z.string().default('3013').transform(Number),
    KAFKA_ENABLED: zod_1.z.string().default('false').transform(v => v === 'true'),
    KAFKA_CLIENT_ID: zod_1.z.string().default('forecasting-service'),
    KAFKA_GROUP_ID: zod_1.z.string().default('forecasting-service-group'),
    FORECAST_CACHE_TTL_SECONDS: zod_1.z.string().default('600').transform(Number),
    RATE_LIMIT_WINDOW_MS: zod_1.z.string().default('60000').transform(Number),
    RATE_LIMIT_MAX_REQUESTS: zod_1.z.string().default('300').transform(Number),
    FORECAST_HORIZON_DAYS: zod_1.z.string().default('90').transform(Number),
    SCHEDULER_INTERVAL_MS: zod_1.z.string().default('3600000').transform(Number), // Hourly
});
function loadForecastingConfig() {
    return (0, shared_config_1.loadConfig)(forecastingConfigSchema, process.env);
}
//# sourceMappingURL=index.js.map