import type { Kafka } from 'kafkajs';
import type { PrismaClient } from '@stayflexi/shared-database';
import type { IEventPublisher } from '@stayflexi/shared-events';
import type { Logger } from '@stayflexi/shared-logger';
export declare class RealTimeAnomalyConsumer {
    private readonly logger;
    private readonly kafka;
    private readonly db;
    private readonly eventPublisher;
    private readonly groupId;
    private consumer;
    private readonly detector;
    constructor(logger: Logger, kafka: Kafka, db: PrismaClient, eventPublisher: IEventPublisher, groupId: string);
    start(): Promise<void>;
    stop(): Promise<void>;
}
