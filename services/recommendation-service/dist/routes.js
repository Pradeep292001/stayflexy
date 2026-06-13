"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.createRecommendationRouter = createRecommendationRouter;
const express_1 = require("express");
const shared_errors_1 = require("@stayflexi/shared-errors");
const RecommendationEngine_1 = require("./algorithms/RecommendationEngine");
function createRecommendationRouter(db, redis, eventPublisher, logger, config) {
    const router = (0, express_1.Router)();
    const engine = new RecommendationEngine_1.RecommendationEngine();
    router.post('/generate', async (req, res, next) => {
        try {
            const { hotelId } = req.body;
            if (!hotelId) {
                throw new shared_errors_1.BadRequestError('hotelId is required');
            }
            // Tenant isolation
            const hotel = await db.hotel.findUnique({ where: { id: hotelId } });
            if (!hotel) {
                throw new shared_errors_1.NotFoundError('Hotel not found');
            }
            if (!req.user?.isServiceCall && hotel.organizationId !== req.user?.organizationId) {
                throw new shared_errors_1.ForbiddenError('Tenant isolation violation');
            }
            // Query latest revenue metrics
            const thirtyDaysAgo = new Date();
            thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
            const metrics = await db.revenueMetric.findMany({
                where: { hotelId, metricDate: { gte: thirtyDaysAgo } },
                orderBy: { metricDate: 'desc' }
            });
            const avgOccupancy = metrics.length > 0
                ? metrics.reduce((sum, m) => sum + Number(m.occupancyRate), 0) / metrics.length
                : 0.60;
            const avgAdr = metrics.length > 0
                ? metrics.reduce((sum, m) => sum + Number(m.adr), 0) / metrics.length
                : 100;
            // Let's assume occupied rooms and total rooms
            const totalRooms = hotel.totalRooms ?? 10;
            const availableRooms = Math.max(1, Math.round(totalRooms * (1 - avgOccupancy)));
            const outputs = engine.generate({
                hotelId,
                organizationId: hotel.organizationId,
                occupancyRate: avgOccupancy,
                averageAdr: avgAdr,
                availableRooms,
                totalRooms,
            });
            // Insert all generated recommendations in DB
            const savedRecommendations = [];
            for (const output of outputs) {
                const created = await db.recommendation.create({
                    data: {
                        organizationId: hotel.organizationId,
                        hotelId,
                        recommendationType: output.recommendationType,
                        recommendationPayload: output.recommendationPayload,
                        confidenceScore: output.confidenceScore,
                        recommendationStatus: 'PENDING',
                        explanation: output.explanation,
                        expiresAt: output.expiresAt,
                    }
                });
                savedRecommendations.push(created);
                // Publish event to Kafka
                await eventPublisher.publish('recommendation.events', {
                    eventType: 'recommendation.generated',
                    aggregateId: created.id,
                    aggregateType: 'Recommendation',
                    organizationId: hotel.organizationId,
                    payload: {
                        recommendationId: created.id,
                        hotelId,
                        organizationId: hotel.organizationId,
                        type: created.recommendationType,
                        confidenceScore: Number(created.confidenceScore),
                    }
                });
            }
            // Clear cache for this hotel
            const cacheKeys = await redis.keys(`recommendations:${hotelId}:*`).catch(() => []);
            if (cacheKeys.length > 0) {
                await redis.del(...cacheKeys).catch(() => { });
            }
            res.json({ success: true, data: savedRecommendations });
        }
        catch (error) {
            next(error);
        }
    });
    router.get('/', async (req, res, next) => {
        try {
            const hotelId = req.query['hotelId'];
            const status = req.query['status'];
            const type = req.query['type'];
            if (!hotelId) {
                throw new shared_errors_1.BadRequestError('hotelId query parameter is required');
            }
            // Tenant isolation
            const hotel = await db.hotel.findUnique({ where: { id: hotelId } });
            if (!hotel) {
                throw new shared_errors_1.NotFoundError('Hotel not found');
            }
            if (!req.user?.isServiceCall && hotel.organizationId !== req.user?.organizationId) {
                throw new shared_errors_1.ForbiddenError('Tenant isolation violation');
            }
            const cacheKey = `recommendations:${hotelId}:${status ?? 'ALL'}:${type ?? 'ALL'}`;
            // Try Redis
            try {
                const cached = await redis.get(cacheKey);
                if (cached) {
                    res.json({ success: true, data: JSON.parse(cached) });
                    return;
                }
            }
            catch (cacheError) {
                logger.warn({ cacheError }, 'Redis cache fetch failed for recommendations');
            }
            // Fetch from DB
            const whereClause = { hotelId };
            if (status)
                whereClause.recommendationStatus = status;
            if (type)
                whereClause.recommendationType = type;
            const recommendations = await db.recommendation.findMany({
                where: whereClause,
                orderBy: { generatedAt: 'desc' },
            });
            // Cache the result
            try {
                await redis.set(cacheKey, JSON.stringify(recommendations), 'EX', config.RECOMMENDATION_CACHE_TTL_SECONDS);
            }
            catch (cacheError) {
                logger.warn({ cacheError }, 'Redis cache save failed for recommendations');
            }
            res.json({ success: true, data: recommendations });
        }
        catch (error) {
            next(error);
        }
    });
    router.put('/:id/status', async (req, res, next) => {
        try {
            const { id } = req.params;
            const { status } = req.body;
            if (!id || !status) {
                throw new shared_errors_1.BadRequestError('id and status are required');
            }
            const validStatuses = ['PENDING', 'ACCEPTED', 'REJECTED', 'EXPIRED', 'APPLIED'];
            if (!validStatuses.includes(status)) {
                throw new shared_errors_1.BadRequestError(`Invalid status. Must be one of: ${validStatuses.join(', ')}`);
            }
            // Fetch recommendation
            const rec = await db.recommendation.findUnique({ where: { id } });
            if (!rec) {
                throw new shared_errors_1.NotFoundError('Recommendation not found');
            }
            // Tenant isolation
            if (!req.user?.isServiceCall && rec.organizationId !== req.user?.organizationId) {
                throw new shared_errors_1.ForbiddenError('Tenant isolation violation');
            }
            // Update status
            const updated = await db.recommendation.update({
                where: { id },
                data: { recommendationStatus: status }
            });
            // Invalidate cache
            const cacheKeys = await redis.keys(`recommendations:${rec.hotelId}:*`).catch(() => []);
            if (cacheKeys.length > 0) {
                await redis.del(...cacheKeys).catch(() => { });
            }
            // Emit event
            await eventPublisher.publish('model.events', {
                eventType: 'model.updated',
                aggregateId: id,
                aggregateType: 'RecommendationModel',
                organizationId: rec.organizationId,
                payload: {
                    modelId: id,
                    modelType: 'RECOMMENDATION',
                    action: 'STATUS_UPDATE',
                    status: status,
                }
            });
            res.json({ success: true, data: updated });
        }
        catch (error) {
            next(error);
        }
    });
    return router;
}
//# sourceMappingURL=routes.js.map