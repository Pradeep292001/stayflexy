"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.loadMLConfig = loadMLConfig;
const zod_1 = require("zod");
const shared_config_1 = require("@stayflexi/shared-config");
const mlConfigSchema = shared_config_1.baseServiceConfigSchema.extend({
    PORT: zod_1.z.string().default('3015').transform(Number),
    KAFKA_ENABLED: zod_1.z.string().default('false').transform(v => v === 'true'),
    KAFKA_CLIENT_ID: zod_1.z.string().default('ml-service'),
    KAFKA_GROUP_ID: zod_1.z.string().default('ml-service-group'),
    RATE_LIMIT_WINDOW_MS: zod_1.z.string().default('60000').transform(Number),
    RATE_LIMIT_MAX_REQUESTS: zod_1.z.string().default('300').transform(Number),
    ML_CACHE_TTL_SECONDS: zod_1.z.string().default('600').transform(Number),
});
function loadMLConfig() {
    return (0, shared_config_1.loadConfig)(mlConfigSchema, process.env);
}
//# sourceMappingURL=index.js.map