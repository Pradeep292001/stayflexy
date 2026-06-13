"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const shared_observability_1 = require("@stayflexi/shared-observability");
(0, shared_observability_1.initTracer)('recommendation-service', { enabled: process.env['OTEL_ENABLED'] !== 'false' });
//# sourceMappingURL=tracing.js.map