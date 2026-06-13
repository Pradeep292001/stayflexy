"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.correlationMiddleware = correlationMiddleware;
const crypto_1 = require("crypto");
function correlationMiddleware(req, _res, next) {
    if (!req.headers['x-correlation-id']) {
        req.headers['x-correlation-id'] = (0, crypto_1.randomUUID)();
    }
    next();
}
//# sourceMappingURL=correlation.js.map