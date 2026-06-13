import type { PrismaClient } from '@stayflexi/shared-database';
import type { IEventPublisher } from '@stayflexi/shared-events';
import type { Logger } from '@stayflexi/shared-logger';
export declare class ForecastingBatchWorker {
    private readonly db;
    private readonly eventPublisher;
    private readonly logger;
    private readonly intervalMs;
    private readonly horizonDays;
    private interval;
    private readonly engine;
    private readonly forecastRepo;
    private isRunning;
    constructor(db: PrismaClient, eventPublisher: IEventPublisher, logger: Logger, intervalMs: number, horizonDays: number);
    start(): void;
    stop(): void;
    runBatch(): Promise<void>;
}
