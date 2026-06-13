import express from 'express';
import type { Logger } from '@stayflexi/shared-logger';
import type { IEventPublisher } from '@stayflexi/shared-events';
import type Redis from 'ioredis';
import type { ForecastingConfig } from './config/index';
export declare function createApp(config: ForecastingConfig, redis: Redis, eventPublisher: IEventPublisher, logger: Logger): express.Application;
