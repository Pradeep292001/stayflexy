import { randomUUID } from 'crypto'
import type { Request, Response, NextFunction } from 'express'

export function tracingMiddleware(req: Request, res: Response, next: NextFunction): void {
  // Skip Socket.IO internal polling requests
  if (req.path.startsWith('/socket.io')) {
    return next()
  }

  const correlationId =
    (req.headers['x-correlation-id'] as string | undefined) ?? randomUUID()

  // Normalize and propagate
  req.headers['x-correlation-id'] = correlationId
  res.setHeader('x-correlation-id', correlationId)

  const requestId = randomUUID()
  res.setHeader('x-request-id', requestId)

  // Track request timing — set the header BEFORE the response is sent
  const startTime = Date.now()
  const originalEnd = res.end.bind(res)
  res.end = function (...args: any[]) {
    if (!res.headersSent) {
      res.setHeader('x-response-time', `${Date.now() - startTime}ms`)
    }
    return originalEnd(...args)
  } as typeof res.end

  next()
}
