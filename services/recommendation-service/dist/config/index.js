"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.loadRecommendationConfig = loadRecommendationConfig;
const zod_1 = require("zod");
const shared_config_1 = require("@stayflexi/shared-config");
const recommendationConfigSchema = shared_config_1.baseServiceConfigSchema.extend({
    PORT: zod_1.z.string().default('3014').transform(Number),
    KAFKA_ENABLED: zod_1.z.string().default('false').transform(v => v === 'true'),
    KAFKA_CLIENT_ID: zod_1.z.string().default('recommendation-service'),
    KAFKA_GROUP_ID: zod_1.z.string().default('recommendation-service-group'),
    RECOMMENDATION_CACHE_TTL_SECONDS: zod_1.z.string().default('600').transform(Number),
    RATE_LIMIT_WINDOW_MS: zod_1.z.string().default('60000').transform(Number),
    RATE_LIMIT_MAX_REQUESTS: zod_1.z.string().default('300').transform(Number),
    SCHEDULER_INTERVAL_MS: zod_1.z.string().default('3600000').transform(Number), // Hourly
});
function loadRecommendationConfig() {
    return (0, shared_config_1.loadConfig)(recommendationConfigSchema, process.env);
}
//# sourceMappingURL=index.js.map