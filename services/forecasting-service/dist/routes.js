"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.createForecastingRouter = createForecastingRouter;
const express_1 = require("express");
const shared_errors_1 = require("@stayflexi/shared-errors");
const ForecastEngine_1 = require("./algorithms/ForecastEngine");
const PrismaForecastRepository_1 = require("./infrastructure/database/PrismaForecastRepository");
function createForecastingRouter(db, redis, eventPublisher, logger, config) {
    const router = (0, express_1.Router)();
    const engine = new ForecastEngine_1.ForecastEngine();
    const forecastRepo = new PrismaForecastRepository_1.PrismaForecastRepository(db);
    // Invalidate cache helper
    const getCacheKey = (hotelId, start, end) => `forecast:${hotelId}:${start}:${end}`;
    router.post('/generate', async (req, res, next) => {
        try {
            const { hotelId, startDate, endDate } = req.body;
            if (!hotelId || !startDate || !endDate) {
                throw new shared_errors_1.BadRequestError('hotelId, startDate, and endDate are required');
            }
            // Tenant isolation
            const hotel = await db.hotel.findUnique({ where: { id: hotelId } });
            if (!hotel) {
                throw new shared_errors_1.NotFoundError('Hotel not found');
            }
            if (!req.user?.isServiceCall && hotel.organizationId !== req.user?.organizationId) {
                throw new shared_errors_1.ForbiddenError('Tenant isolation violation');
            }
            // Check for concurrent generation lock
            const lockKey = `lock:forecast:generate:${hotelId}`;
            const acquired = await redis.set(lockKey, 'locked', 'PX', 10000, 'NX');
            if (!acquired) {
                res.status(409).json({ success: false, error: { code: 'CONCURRENT_REQUEST', message: 'Forecast generation already in progress for this hotel', statusCode: 409 } });
                return;
            }
            try {
                // Fetch historical metrics for last 90 days
                const ninetyDaysAgo = new Date();
                ninetyDaysAgo.setDate(ninetyDaysAgo.getDate() - 90);
                const historicalMetrics = await db.revenueMetric.findMany({
                    where: { hotelId, metricDate: { gte: ninetyDaysAgo } },
                    orderBy: { metricDate: 'asc' }
                });
                // Map to HistoricalMetric
                const mappedMetrics = historicalMetrics.map(m => ({
                    date: m.metricDate.toISOString().split('T')[0],
                    occupancyRate: Number(m.occupancyRate),
                    adr: Number(m.adr),
                    revpar: Number(m.revpar),
                    bookingCount: m.bookingCount,
                }));
                // Generate target dates list
                const targetDates = [];
                const start = new Date(startDate);
                const end = new Date(endDate);
                for (let d = new Date(start); d <= end; d.setDate(d.getDate() + 1)) {
                    targetDates.push(d.toISOString().split('T')[0]);
                }
                const forecasts = engine.generate({
                    hotelId,
                    organizationId: hotel.organizationId,
                    targetDates,
                    historicalMetrics: mappedMetrics,
                    totalRooms: hotel.totalRooms,
                });
                await forecastRepo.upsertMany(forecasts);
                // Clear cache
                const cacheKey = getCacheKey(hotelId, startDate, endDate);
                await redis.del(cacheKey).catch(() => { });
                // Emit events
                const avgOccupancy = forecasts.reduce((sum, f) => sum + f.projectedOccupancy, 0) / (forecasts.length || 1);
                const avgRevPar = forecasts.reduce((sum, f) => sum + f.projectedRevPar, 0) / (forecasts.length || 1);
                const confidence = forecasts[0]?.confidence ?? 'MEDIUM';
                await eventPublisher.publish('pricing.events', {
                    eventType: 'forecast.generated',
                    aggregateId: hotelId,
                    aggregateType: 'Forecast',
                    organizationId: hotel.organizationId,
                    payload: {
                        hotelId,
                        organizationId: hotel.organizationId,
                        forecastDates: targetDates.slice(0, 5),
                        averageProjectedOccupancy: Math.round(avgOccupancy * 10000) / 10000,
                        averageProjectedRevPar: Math.round(avgRevPar * 100) / 100,
                        confidence,
                    }
                });
                await eventPublisher.publish('prediction.events', {
                    eventType: 'prediction.completed',
                    aggregateId: hotelId,
                    aggregateType: 'Prediction',
                    organizationId: hotel.organizationId,
                    payload: {
                        predictionType: 'DEMAND_FORECAST',
                        hotelId,
                        datesCount: forecasts.length,
                    }
                });
                res.json({ success: true, data: forecasts });
            }
            finally {
                await redis.del(lockKey).catch(() => { });
            }
        }
        catch (error) {
            next(error);
        }
    });
    router.get('/', async (req, res, next) => {
        try {
            const hotelId = req.query['hotelId'];
            const startDate = req.query['startDate'];
            const endDate = req.query['endDate'];
            if (!hotelId || !startDate || !endDate) {
                throw new shared_errors_1.BadRequestError('hotelId, startDate, and endDate query parameters are required');
            }
            // Tenant isolation
            const hotel = await db.hotel.findUnique({ where: { id: hotelId } });
            if (!hotel) {
                throw new shared_errors_1.NotFoundError('Hotel not found');
            }
            if (!req.user?.isServiceCall && hotel.organizationId !== req.user?.organizationId) {
                throw new shared_errors_1.ForbiddenError('Tenant isolation violation');
            }
            const cacheKey = getCacheKey(hotelId, startDate, endDate);
            // Try cache
            try {
                const cached = await redis.get(cacheKey);
                if (cached) {
                    res.json({ success: true, data: JSON.parse(cached) });
                    return;
                }
            }
            catch (cacheError) {
                logger.warn({ cacheError }, 'Redis cache fetch failed, querying DB directly');
            }
            // Fetch from DB
            let forecasts = await forecastRepo.findByHotelAndDateRange(hotelId, startDate, endDate);
            // If empty, generate on the fly
            if (forecasts.length === 0) {
                const ninetyDaysAgo = new Date();
                ninetyDaysAgo.setDate(ninetyDaysAgo.getDate() - 90);
                const historicalMetrics = await db.revenueMetric.findMany({
                    where: { hotelId, metricDate: { gte: ninetyDaysAgo } },
                    orderBy: { metricDate: 'asc' }
                });
                const mappedMetrics = historicalMetrics.map(m => ({
                    date: m.metricDate.toISOString().split('T')[0],
                    occupancyRate: Number(m.occupancyRate),
                    adr: Number(m.adr),
                    revpar: Number(m.revpar),
                    bookingCount: m.bookingCount,
                }));
                const targetDates = [];
                const start = new Date(startDate);
                const end = new Date(endDate);
                for (let d = new Date(start); d <= end; d.setDate(d.getDate() + 1)) {
                    targetDates.push(d.toISOString().split('T')[0]);
                }
                const generated = engine.generate({
                    hotelId,
                    organizationId: hotel.organizationId,
                    targetDates,
                    historicalMetrics: mappedMetrics,
                    totalRooms: hotel.totalRooms,
                });
                await forecastRepo.upsertMany(generated);
                forecasts = await forecastRepo.findByHotelAndDateRange(hotelId, startDate, endDate);
            }
            // Save to cache
            try {
                await redis.set(cacheKey, JSON.stringify(forecasts), 'EX', config.FORECAST_CACHE_TTL_SECONDS);
            }
            catch (cacheError) {
                logger.warn({ cacheError }, 'Redis cache save failed');
            }
            res.json({ success: true, data: forecasts });
        }
        catch (error) {
            next(error);
        }
    });
    router.post('/cancellation-probability', async (req, res, next) => {
        try {
            const { hotelId, leadTime, source, roomRate } = req.body;
            if (!hotelId || leadTime === undefined || !source || roomRate === undefined) {
                throw new shared_errors_1.BadRequestError('hotelId, leadTime, source, and roomRate are required');
            }
            // Tenant isolation
            const hotel = await db.hotel.findUnique({ where: { id: hotelId } });
            if (!hotel) {
                throw new shared_errors_1.NotFoundError('Hotel not found');
            }
            if (!req.user?.isServiceCall && hotel.organizationId !== req.user?.organizationId) {
                throw new shared_errors_1.ForbiddenError('Tenant isolation violation');
            }
            // Fetch historical cancellation rate
            const ninetyDaysAgo = new Date();
            ninetyDaysAgo.setDate(ninetyDaysAgo.getDate() - 90);
            const metrics = await db.revenueMetric.findMany({
                where: { hotelId, metricDate: { gte: ninetyDaysAgo } },
                select: { cancellationRate: true }
            });
            const avgCancellationRate = metrics.length > 0
                ? metrics.reduce((sum, m) => sum + Number(m.cancellationRate), 0) / metrics.length
                : 0.15;
            const prediction = engine.predictCancellationProbability({
                hotelId,
                organizationId: hotel.organizationId,
                leadTime,
                source,
                roomRate,
                averageHistoricalCancellationRate: avgCancellationRate,
            });
            res.json({ success: true, data: prediction });
        }
        catch (error) {
            next(error);
        }
    });
    return router;
}
//# sourceMappingURL=routes.js.map