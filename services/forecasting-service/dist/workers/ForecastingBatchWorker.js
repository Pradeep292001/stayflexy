"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.ForecastingBatchWorker = void 0;
const ForecastEngine_1 = require("../algorithms/ForecastEngine");
const PrismaForecastRepository_1 = require("../infrastructure/database/PrismaForecastRepository");
class ForecastingBatchWorker {
    db;
    eventPublisher;
    logger;
    intervalMs;
    horizonDays;
    interval = null;
    engine = new ForecastEngine_1.ForecastEngine();
    forecastRepo;
    isRunning = false;
    constructor(db, eventPublisher, logger, intervalMs, horizonDays) {
        this.db = db;
        this.eventPublisher = eventPublisher;
        this.logger = logger;
        this.intervalMs = intervalMs;
        this.horizonDays = horizonDays;
        this.forecastRepo = new PrismaForecastRepository_1.PrismaForecastRepository(db);
    }
    start() {
        this.logger.info({ intervalMs: this.intervalMs }, 'Forecasting batch worker started');
        // Run immediately on startup
        void this.runBatch();
        this.interval = setInterval(() => {
            void this.runBatch();
        }, this.intervalMs);
    }
    stop() {
        if (this.interval) {
            clearInterval(this.interval);
            this.interval = null;
        }
        this.logger.info('Forecasting batch worker stopped');
    }
    async runBatch() {
        if (this.isRunning) {
            this.logger.warn('Forecasting batch run already in progress, skipping');
            return;
        }
        this.isRunning = true;
        this.logger.info('Starting forecasting batch job...');
        try {
            // Fetch all active hotels
            const hotels = await this.db.hotel.findMany({
                select: { id: true, organizationId: true, totalRooms: true }
            });
            this.logger.info({ hotelCount: hotels.length }, 'Fetched hotels for batch forecasting');
            for (const hotel of hotels) {
                try {
                    const ninetyDaysAgo = new Date();
                    ninetyDaysAgo.setDate(ninetyDaysAgo.getDate() - 90);
                    const historicalMetrics = await this.db.revenueMetric.findMany({
                        where: { hotelId: hotel.id, metricDate: { gte: ninetyDaysAgo } },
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
                    const today = new Date();
                    for (let i = 0; i < this.horizonDays; i++) {
                        const d = new Date(today);
                        d.setDate(today.getDate() + i);
                        targetDates.push(d.toISOString().split('T')[0]);
                    }
                    const forecasts = this.engine.generate({
                        hotelId: hotel.id,
                        organizationId: hotel.organizationId,
                        targetDates,
                        historicalMetrics: mappedMetrics,
                        totalRooms: hotel.totalRooms,
                    });
                    await this.forecastRepo.upsertMany(forecasts);
                    // Publish events
                    const avgOccupancy = forecasts.reduce((sum, f) => sum + f.projectedOccupancy, 0) / (forecasts.length || 1);
                    const avgRevPar = forecasts.reduce((sum, f) => sum + f.projectedRevPar, 0) / (forecasts.length || 1);
                    const confidence = forecasts[0]?.confidence ?? 'MEDIUM';
                    await this.eventPublisher.publish('pricing.events', {
                        eventType: 'forecast.generated',
                        aggregateId: hotel.id,
                        aggregateType: 'Forecast',
                        organizationId: hotel.organizationId,
                        payload: {
                            hotelId: hotel.id,
                            organizationId: hotel.organizationId,
                            forecastDates: targetDates.slice(0, 5),
                            averageProjectedOccupancy: Math.round(avgOccupancy * 10000) / 10000,
                            averageProjectedRevPar: Math.round(avgRevPar * 100) / 100,
                            confidence,
                        }
                    });
                    await this.eventPublisher.publish('prediction.events', {
                        eventType: 'prediction.completed',
                        aggregateId: hotel.id,
                        aggregateType: 'Prediction',
                        organizationId: hotel.organizationId,
                        payload: {
                            predictionType: 'DEMAND_FORECAST',
                            hotelId: hotel.id,
                            datesCount: forecasts.length,
                        }
                    });
                    this.logger.info({ hotelId: hotel.id, forecastPoints: forecasts.length }, 'Generated batch forecasts for hotel');
                }
                catch (hotelError) {
                    this.logger.error({ hotelId: hotel.id, err: hotelError }, 'Failed to generate batch forecasts for hotel');
                }
            }
            this.logger.info('Forecasting batch job completed successfully');
        }
        catch (error) {
            this.logger.error({ err: error }, 'Error in forecasting batch job');
        }
        finally {
            this.isRunning = false;
        }
    }
}
exports.ForecastingBatchWorker = ForecastingBatchWorker;
//# sourceMappingURL=ForecastingBatchWorker.js.map