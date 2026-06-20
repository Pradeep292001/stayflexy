import { z } from 'zod'
import { loadConfig, baseServiceConfigSchema } from '@smartflexi/shared-config'

const forecastingConfigSchema = baseServiceConfigSchema.extend({
  PORT: z.string().default('3013').transform(Number),
  KAFKA_ENABLED: z.string().default('false').transform(v => v === 'true'),
  KAFKA_CLIENT_ID: z.string().default('forecasting-service'),
  KAFKA_GROUP_ID: z.string().default('forecasting-service-group'),
  FORECAST_CACHE_TTL_SECONDS: z.string().default('600').transform(Number),
  RATE_LIMIT_WINDOW_MS: z.string().default('60000').transform(Number),
  RATE_LIMIT_MAX_REQUESTS: z.string().default('300').transform(Number),
  FORECAST_HORIZON_DAYS: z.string().default('90').transform(Number),
  SCHEDULER_INTERVAL_MS: z.string().default('3600000').transform(Number), // Hourly
})

export type ForecastingConfig = z.infer<typeof forecastingConfigSchema>

export function loadForecastingConfig(): ForecastingConfig {
  return loadConfig(forecastingConfigSchema as any, process.env as Record<string, string | undefined>)
}
