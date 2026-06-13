import type { PrismaClient } from '@stayflexi/shared-database';
import type { IEventPublisher } from '@stayflexi/shared-events';
import type { Logger } from '@stayflexi/shared-logger';
export declare class RecommendationBatchWorker {
    private readonly db;
    private readonly eventPublisher;
    private readonly logger;
    private readonly intervalMs;
    private interval;
    private readonly engine;
    private isRunning;
    constructor(db: PrismaClient, eventPublisher: IEventPublisher, logger: Logger, intervalMs: number);
    start(): void;
    stop(): void;
    runBatch(): Promise<void>;
}
