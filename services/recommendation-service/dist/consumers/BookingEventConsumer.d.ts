import type { Kafka } from 'kafkajs';
import type { Logger } from '@stayflexi/shared-logger';
import type Redis from 'ioredis';
export declare class BookingEventConsumer {
    private readonly logger;
    private readonly kafka;
    private readonly redis;
    private readonly groupId;
    private consumer;
    constructor(logger: Logger, kafka: Kafka, redis: Redis, groupId: string);
    start(): Promise<void>;
    stop(): Promise<void>;
}
