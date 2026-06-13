"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.createMLRouter = createMLRouter;
const express_1 = require("express");
const shared_errors_1 = require("@stayflexi/shared-errors");
const CustomerSegmentation_1 = require("./algorithms/CustomerSegmentation");
const AnomalyDetector_1 = require("./algorithms/AnomalyDetector");
const LLMCommandParser_1 = require("./algorithms/LLMCommandParser");
function createMLRouter(db, redis, eventPublisher, logger, config) {
    const router = (0, express_1.Router)();
    const segmentationEngine = new CustomerSegmentation_1.CustomerSegmentation();
    const anomalyEngine = new AnomalyDetector_1.AnomalyDetector();
    const commandEngine = new LLMCommandParser_1.LLMCommandParser();
    router.post('/segmentation', async (req, res, next) => {
        try {
            const { guestId, organizationId, bookingCount, totalSpend, cancellationCount } = req.body;
            if (!guestId || !organizationId) {
                throw new shared_errors_1.BadRequestError('guestId and organizationId are required');
            }
            // Tenant isolation
            if (!req.user?.isServiceCall && req.user?.organizationId !== organizationId) {
                throw new shared_errors_1.ForbiddenError('Tenant isolation violation');
            }
            const cacheKey = `ml:segmentation:${organizationId}:${guestId}`;
            // Try cache
            try {
                const cached = await redis.get(cacheKey);
                if (cached) {
                    res.json({ success: true, data: JSON.parse(cached) });
                    return;
                }
            }
            catch (cacheError) {
                logger.warn({ cacheError }, 'Redis cache fetch failed for segmentation');
            }
            let finalBookingCount = bookingCount;
            let finalTotalSpend = totalSpend;
            let finalCancellationCount = cancellationCount;
            // If stats are not provided, query the database dynamically
            if (finalBookingCount === undefined || finalTotalSpend === undefined || finalCancellationCount === undefined) {
                const bookings = await db.booking.findMany({
                    where: {
                        organizationId,
                        guests: {
                            some: { id: guestId }
                        }
                    },
                    select: {
                        status: true,
                        totalAmount: true
                    }
                });
                if (finalBookingCount === undefined) {
                    finalBookingCount = bookings.filter((b) => b.status === 'CHECKED_OUT' || b.status === 'CHECKED_IN').length;
                }
                if (finalCancellationCount === undefined) {
                    finalCancellationCount = bookings.filter((b) => b.status === 'CANCELLED' || b.status === 'NO_SHOW').length;
                }
                if (finalTotalSpend === undefined) {
                    finalTotalSpend = bookings
                        .filter((b) => b.status === 'CHECKED_OUT')
                        .reduce((sum, b) => sum + Number(b.totalAmount), 0);
                }
            }
            const segmentResult = segmentationEngine.segment({
                guestId,
                organizationId,
                bookingCount: finalBookingCount,
                totalSpend: finalTotalSpend,
                cancellationCount: finalCancellationCount,
            });
            // Store in cache
            try {
                await redis.set(cacheKey, JSON.stringify(segmentResult), 'EX', config.ML_CACHE_TTL_SECONDS);
            }
            catch (cacheError) {
                logger.warn({ cacheError }, 'Redis cache save failed for segmentation');
            }
            // Emit event
            await eventPublisher.publish('prediction.events', {
                eventType: 'prediction.completed',
                aggregateId: guestId,
                aggregateType: 'CustomerSegment',
                organizationId,
                payload: {
                    predictionType: 'CUSTOMER_SEGMENTATION',
                    guestId,
                    segment: segmentResult.segment,
                    confidenceScore: segmentResult.confidenceScore,
                }
            });
            res.json({ success: true, data: segmentResult });
        }
        catch (error) {
            next(error);
        }
    });
    router.post('/anomaly/detect', async (req, res, next) => {
        try {
            const { hotelId, eventType, payload } = req.body;
            if (!hotelId || !eventType || !payload) {
                throw new shared_errors_1.BadRequestError('hotelId, eventType, and payload are required');
            }
            // Tenant isolation
            const hotel = await db.hotel.findUnique({ where: { id: hotelId } });
            if (!hotel) {
                throw new shared_errors_1.NotFoundError('Hotel not found');
            }
            if (!req.user?.isServiceCall && hotel.organizationId !== req.user?.organizationId) {
                throw new shared_errors_1.ForbiddenError('Tenant isolation violation');
            }
            const detection = anomalyEngine.detect({
                hotelId,
                organizationId: hotel.organizationId,
                eventType,
                payload,
            });
            if (detection.isAnomaly) {
                // Save to DB
                await db.anomalyDetection.create({
                    data: {
                        organizationId: hotel.organizationId,
                        hotelId,
                        anomalyType: detection.anomalyType,
                        anomalyPayload: detection.details,
                        riskScore: detection.riskScore,
                        detectedAt: new Date(),
                    }
                });
                // Publish event to Kafka if risk score is high
                if (detection.riskScore >= 0.7) {
                    await eventPublisher.publish('anomaly.events', {
                        eventType: 'anomaly.detected',
                        aggregateId: hotelId,
                        aggregateType: 'Anomaly',
                        organizationId: hotel.organizationId,
                        payload: {
                            hotelId,
                            organizationId: hotel.organizationId,
                            anomalyType: detection.anomalyType,
                            riskScore: detection.riskScore,
                            explanation: detection.explanation,
                        }
                    });
                }
            }
            res.json({ success: true, data: detection });
        }
        catch (error) {
            next(error);
        }
    });
    router.post('/parse-command', async (req, res, next) => {
        try {
            const { command } = req.body;
            if (!command) {
                throw new shared_errors_1.BadRequestError('command is required');
            }
            const parsed = commandEngine.parse(command);
            res.json({ success: true, data: parsed });
        }
        catch (error) {
            next(error);
        }
    });
    return router;
}
//# sourceMappingURL=routes.js.map