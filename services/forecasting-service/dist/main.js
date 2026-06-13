"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
require("./tracing");
const index_1 = require("./config/index");
const shared_logger_1 = require("@stayflexi/shared-logger");
const shared_events_1 = require("@stayflexi/shared-events");
const shared_database_1 = require("@stayflexi/shared-database");
const ioredis_1 = __importDefault(require("ioredis"));
const app_1 = require("./app");
const ForecastingBatchWorker_1 = require("./workers/ForecastingBatchWorker");
const BookingEventConsumer_1 = require("./consumers/BookingEventConsumer");
async function main() {
    const config = (0, index_1.loadForecastingConfig)();
    const logger = (0, shared_logger_1.createLogger)({
        serviceName: 'forecasting-service',
        environment: config.NODE_ENV,
        level: config.LOG_LEVEL,
    });
    logger.info('Starting forecasting-service...');
    const redis = new ioredis_1.default(config.REDIS_URL, { maxRetriesPerRequest: 3, lazyConnect: false, enableReadyCheck: true });
    await redis.ping();
    logger.info('Redis connected');
    const eventPublisher = await (0, shared_events_1.createEventPublisher)({
        brokers: config.KAFKA_BROKERS,
        clientId: config.KAFKA_CLIENT_ID,
        enabled: config.KAFKA_ENABLED,
    });
    logger.info({ connected: eventPublisher.isConnected() }, 'Event publisher initialized');
    const app = (0, app_1.createApp)(config, redis, eventPublisher, logger);
    const batchWorker = new ForecastingBatchWorker_1.ForecastingBatchWorker((0, shared_database_1.getPrismaClient)(config.DATABASE_URL), eventPublisher, logger, config.SCHEDULER_INTERVAL_MS, config.FORECAST_HORIZON_DAYS);
    batchWorker.start();
    let bookingConsumer = null;
    if (config.KAFKA_ENABLED) {
        const { Kafka } = await Promise.resolve().then(() => __importStar(require('kafkajs')));
        const kafka = new Kafka({
            clientId: `${config.KAFKA_CLIENT_ID}-consumer`,
            brokers: config.KAFKA_BROKERS.split(',').map(b => b.trim()),
            retry: { retries: 5, initialRetryTime: 1000 },
        });
        bookingConsumer = new BookingEventConsumer_1.BookingEventConsumer(logger, kafka, redis, config.KAFKA_GROUP_ID);
        bookingConsumer.start().catch((err) => {
            logger.error({ err }, 'Booking event consumer failed to start');
        });
    }
    const server = app.listen(config.PORT, () => {
        logger.info({ port: config.PORT, env: config.NODE_ENV }, 'forecasting-service listening');
    });
    const shutdown = async (signal) => {
        logger.info({ signal }, 'Graceful shutdown initiated');
        batchWorker.stop();
        if (bookingConsumer)
            await bookingConsumer.stop().catch(() => { });
        server.close(async () => {
            try {
                await eventPublisher.disconnect();
                await (0, shared_database_1.getPrismaClient)().$disconnect();
                redis.disconnect();
                logger.info('forecasting-service shut down gracefully');
                process.exit(0);
            }
            catch (err) {
                logger.error({ err }, 'Error during shutdown');
                process.exit(1);
            }
        });
        setTimeout(() => { logger.error('Forced shutdown after timeout'); process.exit(1); }, 15_000);
    };
    process.on('SIGTERM', () => { void shutdown('SIGTERM'); });
    process.on('SIGINT', () => { void shutdown('SIGINT'); });
    process.on('uncaughtException', (err) => { logger.error({ err }, 'Uncaught exception'); process.exit(1); });
    process.on('unhandledRejection', (reason) => { logger.error({ reason }, 'Unhandled rejection'); });
}
main().catch((err) => {
    console.error('[forecasting-service] Fatal startup error:', err);
    process.exit(1);
});
//# sourceMappingURL=main.js.map