import { z } from 'zod'
import { loadConfig, baseServiceConfigSchema } from '@smartflexi/shared-config'

const mlConfigSchema = baseServiceConfigSchema.extend({
  PORT: z.string().default('3015').transform(Number),
  KAFKA_ENABLED: z.string().default('false').transform(v => v === 'true'),
  KAFKA_CLIENT_ID: z.string().default('ml-service'),
  KAFKA_GROUP_ID: z.string().default('ml-service-group'),
  RATE_LIMIT_WINDOW_MS: z.string().default('60000').transform(Number),
  RATE_LIMIT_MAX_REQUESTS: z.string().default('300').transform(Number),
  ML_CACHE_TTL_SECONDS: z.string().default('600').transform(Number),
})

export type MLConfig = z.infer<typeof mlConfigSchema>

export function loadMLConfig(): MLConfig {
  return loadConfig(mlConfigSchema as any, process.env as Record<string, string | undefined>)
}
