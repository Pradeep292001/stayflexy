import { Router } from 'express';
import type { PrismaClient } from '@stayflexi/shared-database';
import type Redis from 'ioredis';
export declare function createHealthRouter(db: PrismaClient, redis: Redis): Router;
