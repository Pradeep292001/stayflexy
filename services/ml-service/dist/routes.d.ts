import { Router } from 'express';
import type { PrismaClient } from '@stayflexi/shared-database';
import type Redis from 'ioredis';
import type { IEventPublisher } from '@stayflexi/shared-events';
import type { Logger } from '@stayflexi/shared-logger';
import type { MLConfig } from './config';
export declare function createMLRouter(db: PrismaClient, redis: Redis, eventPublisher: IEventPublisher, logger: Logger, config: MLConfig): Router;
