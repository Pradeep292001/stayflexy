import { z } from 'zod'
import { loadConfig, baseServiceConfigSchema } from '@smartflexi/shared-config'

const searchConfigSchema = baseServiceConfigSchema.extend({
  PORT: z.string().default('3016').transform(Number),
  KAFKA_ENABLED: z.string().default('false').transform(v => v === 'true'),
  KAFKA_CLIENT_ID: z.string().default('search-service'),
  KAFKA_GROUP_ID: z.string().default('search-service-group'),
  SEARCH_CACHE_TTL_SECONDS: z.string().default('300').transform(Number),
  RATE_LIMIT_WINDOW_MS: z.string().default('60000').transform(Number),
  RATE_LIMIT_MAX_REQUESTS: z.string().default('500').transform(Number),
})

export type SearchConfig = z.infer<typeof searchConfigSchema>

export function loadSearchConfig(): SearchConfig {
  return loadConfig(searchConfigSchema as any, process.env as Record<string, string | undefined>)
}
