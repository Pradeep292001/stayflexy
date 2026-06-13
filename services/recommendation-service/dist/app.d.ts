import express from 'express';
import type { Logger } from '@stayflexi/shared-logger';
import type { IEventPublisher } from '@stayflexi/shared-events';
import type Redis from 'ioredis';
import type { RecommendationConfig } from './config/index';
export declare function createApp(config: RecommendationConfig, redis: Redis, eventPublisher: IEventPublisher, logger: Logger): express.Application;
