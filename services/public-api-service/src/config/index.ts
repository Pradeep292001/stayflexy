import { z } from 'zod'
import { loadConfig, baseServiceConfigSchema } from '@smartflexi/shared-config'

const publicApiConfigSchema = baseServiceConfigSchema.extend({
  PORT: z.string().default('3020').transform(Number),
  KAFKA_ENABLED: z.string().default('false').transform(v => v === 'true'),
  KAFKA_CLIENT_ID: z.string().default('public-api-service'),
  KAFKA_GROUP_ID: z.string().default('public-api-service-group'),
  RATE_LIMIT_WINDOW_MS: z.string().default('60000').transform(Number),
  RATE_LIMIT_MAX_REQUESTS: z.string().default('100').transform(Number),
  REQUIRE_SIGNING: z.string().default('false').transform(v => v === 'true'),
})

export type PublicApiConfig = z.infer<typeof publicApiConfigSchema>

export function loadPublicApiConfig(): PublicApiConfig {
  return loadConfig(publicApiConfigSchema as any, process.env as Record<string, string | undefined>)
}
