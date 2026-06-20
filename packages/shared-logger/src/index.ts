import pino from 'pino'
import pinoHttp from 'pino-http'

export interface LoggerOptions {
  level?: 'debug' | 'info' | 'warn' | 'error'
  prettyPrint?: boolean
  serviceName: string
  environment?: string
}

export type Logger = pino.Logger

export function createLogger(options: LoggerOptions): Logger {
  const isDev =
    (options.environment ?? process.env['NODE_ENV'] ?? 'development') ===
    'development'

  let transport = undefined
  if (isDev) {
    try {
      require.resolve('pino-pretty')
      transport = {
        target: 'pino-pretty',
        options: {
          colorize: true,
          translateTime: 'SYS:standard',
          ignore: 'pid,hostname',
        },
      }
    } catch {
      // pino-pretty not found, fallback to default JSON logging
    }
  }

  return pino({
    name: options.serviceName,
    level: options.level ?? (isDev ? 'debug' : 'info'),
    base: {
      service: options.serviceName,
      env: options.environment ?? process.env['NODE_ENV'],
    },
    timestamp: pino.stdTimeFunctions.isoTime,
    ...(transport ? { transport } : {}),
  })
}

export function createRequestLogger(
  logger: Logger
): ReturnType<typeof pinoHttp> {
  return pinoHttp({
    logger,
    customLogLevel: (_req: any, res: any) => {
      if (res.statusCode >= 500) return 'error'
      if (res.statusCode >= 400) return 'warn'
      return 'info'
    },
    customSuccessMessage: (req: any, res: any) =>
      `${req.method} ${req.url} ${res.statusCode}`,
    customReceivedMessage: (req: any) => `Incoming ${req.method} ${req.url}`,
    serializers: {
      req: (req: Record<string, unknown>) => ({
        method: req['method'],
        url: req['url'],
        correlationId: (
          req['headers'] as Record<string, unknown>
        )?.['x-correlation-id'],
      }),
      res: (res: Record<string, unknown>) => ({
        statusCode: res['statusCode'],
      }),
    },
  })
}
