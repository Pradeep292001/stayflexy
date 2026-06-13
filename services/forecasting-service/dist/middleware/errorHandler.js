"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.createErrorHandler = createErrorHandler;
const shared_errors_1 = require("@stayflexi/shared-errors");
function createErrorHandler(logger) {
    return (err, req, res, _next) => {
        if (err instanceof shared_errors_1.AppError) {
            res.status(err.statusCode).json({
                success: false,
                error: { code: err.code, message: err.message, statusCode: err.statusCode },
            });
            return;
        }
        logger.error({ err, path: req.path, method: req.method }, 'Unhandled error');
        res.status(500).json({
            success: false,
            error: { code: 'INTERNAL_ERROR', message: 'An internal error occurred', statusCode: 500 },
        });
    };
}
//# sourceMappingURL=errorHandler.js.map