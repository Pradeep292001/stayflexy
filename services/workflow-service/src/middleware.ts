import { Request, Response, NextFunction } from 'express';
import { v4 as uuidv4 } from 'uuid';
import { ZodError } from 'zod';
import { Prisma } from '@prisma/client';

export function correlationIdMiddleware(req: Request, res: Response, next: NextFunction): void {
  const correlationId =
    (req.headers['x-correlation-id'] as string | undefined) ?? uuidv4();
  res.setHeader('x-correlation-id', correlationId);
  (req as Request & { correlationId: string }).correlationId = correlationId;
  next();
}

export interface AppError extends Error {
  statusCode?: number;
}

export function errorHandler(
  err: AppError | ZodError | Prisma.PrismaClientKnownRequestError,
  _req: Request,
  res: Response,
  _next: NextFunction
): void {
  if (err instanceof ZodError) {
    res.status(400).json({ error: 'Validation error', details: err.errors });
    return;
  }

  if (err instanceof Prisma.PrismaClientKnownRequestError) {
    if (err.code === 'P2002') {
      res.status(409).json({ error: 'Conflict: resource already exists', code: 'P2002' });
      return;
    }
    if (err.code === 'P2025') {
      res.status(404).json({ error: 'Not found', code: 'P2025' });
      return;
    }
  }

  const appErr = err as AppError;
  const statusCode = appErr.statusCode ?? 500;
  const message = statusCode < 500 ? appErr.message : 'Internal server error';

  if (statusCode >= 500) {
    console.error('[ERROR]', err);
  }

  res.status(statusCode).json({ error: message });
}
