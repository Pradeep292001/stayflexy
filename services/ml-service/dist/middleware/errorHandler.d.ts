import type { Request, Response, NextFunction } from 'express';
import type { Logger } from '@stayflexi/shared-logger';
export declare function createErrorHandler(logger: Logger): (err: Error, req: Request, res: Response, _next: NextFunction) => void;
