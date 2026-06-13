import { Router } from 'express';
import type { PrismaClient } from '@stayflexi/shared-database';
import type Redis from 'ioredis';
import type { IEventPublisher } from '@stayflexi/shared-events';
import type { Logger } from '@stayflexi/shared-logger';
import type { RecommendationConfig } from './config';
export declare function createRecommendationRouter(db: PrismaClient, redis: Redis, eventPublisher: IEventPublisher, logger: Logger, config: RecommendationConfig): Router;
