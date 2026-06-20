import { z } from 'zod'
import { loadConfig, baseServiceConfigSchema } from '@smartflexi/shared-config'

const developerConfigSchema = baseServiceConfigSchema.extend({
  PORT: z.string().default('3019').transform(Number),
  KAFKA_ENABLED: z.string().default('false').transform(v => v === 'true'),
  KAFKA_CLIENT_ID: z.string().default('developer-platform-service'),
  KAFKA_GROUP_ID: z.string().default('developer-platform-service-group'),
  RATE_LIMIT_WINDOW_MS: z.string().default('60000').transform(Number),
  RATE_LIMIT_MAX_REQUESTS: z.string().default('500').transform(Number),
  WEBHOOK_RETRY_MAX_ATTEMPTS: z.string().default('5').transform(Number),
  WEBHOOK_RETRY_INITIAL_DELAY_MS: z.string().default('1000').transform(Number),
})

export type DeveloperConfig = z.infer<typeof developerConfigSchema>

export function loadDeveloperConfig(): DeveloperConfig {
  return loadConfig(developerConfigSchema as any, process.env as Record<string, string | undefined>)
}
