import { Request, Response, NextFunction } from 'express';
import { Prisma } from '@prisma/client';
import { ZodError } from 'zod';

declare global {
  namespace Express {
    interface Request {
      correlationId: string;
      userId: string;
      organizationId: string;
      userRole: string;
    }
  }
}

export function correlationMiddleware(req: Request, _res: Response, next: NextFunction): void {
  req.correlationId =
    (req.headers['x-correlation-id'] as string | undefined) ?? crypto.randomUUID();
  req.userId = (req.headers['x-user-id'] as string | undefined) ?? '';
  req.organizationId = (req.headers['x-organization-id'] as string | undefined) ?? '';
  req.userRole = (req.headers['x-user-role'] as string | undefined) ?? '';
  next();
}

interface AppError {
  success: false;
  error: {
    code: string;
    message: string;
    statusCode: number;
  };
  correlationId?: string;
}

export function errorHandler(
  err: unknown,
  req: Request,
  res: Response,
  _next: NextFunction,
): void {
  const correlationId = req.correlationId;

  if (err instanceof ZodError) {
    const response: AppError = {
      success: false,
      error: {
        code: 'VALIDATION_ERROR',
        message: err.errors.map((e) => `${e.path.join('.')}: ${e.message}`).join('; '),
        statusCode: 400,
      },
      correlationId,
    };
    res.status(400).json(response);
    return;
  }

  if (err instanceof Prisma.PrismaClientKnownRequestError) {
    if (err.code === 'P2002') {
      const response: AppError = {
        success: false,
        error: { code: 'CONFLICT', message: 'Resource already exists', statusCode: 409 },
        correlationId,
      };
      res.status(409).json(response);
      return;
    }
    if (err.code === 'P2025') {
      const response: AppError = {
        success: false,
        error: { code: 'NOT_FOUND', message: 'Resource not found', statusCode: 404 },
        correlationId,
      };
      res.status(404).json(response);
      return;
    }
    if (err.code === 'P2003') {
      const response: AppError = {
        success: false,
        error: {
          code: 'BAD_REQUEST',
          message: 'Invalid reference: related resource not found',
          statusCode: 400,
        },
        correlationId,
      };
      res.status(400).json(response);
      return;
    }
  }

  console.error('[ErrorHandler] Unhandled error:', err);

  const response: AppError = {
    success: false,
    error: {
      code: 'INTERNAL_ERROR',
      message: 'An internal server error occurred',
      statusCode: 500,
    },
    correlationId,
  };
  res.status(500).json(response);
}
