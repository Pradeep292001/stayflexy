import { z } from 'zod'
import { loadConfig, baseServiceConfigSchema } from '@smartflexi/shared-config'

const discoveryConfigSchema = baseServiceConfigSchema.extend({
  PORT: z.string().default('3017').transform(Number),
  KAFKA_ENABLED: z.string().default('false').transform(v => v === 'true'),
  KAFKA_CLIENT_ID: z.string().default('discovery-service'),
  KAFKA_GROUP_ID: z.string().default('discovery-service-group'),
  DISCOVERY_CACHE_TTL_SECONDS: z.string().default('300').transform(Number),
  RATE_LIMIT_WINDOW_MS: z.string().default('60000').transform(Number),
  RATE_LIMIT_MAX_REQUESTS: z.string().default('500').transform(Number),
})

export type DiscoveryConfig = z.infer<typeof discoveryConfigSchema>

export function loadDiscoveryConfig(): DiscoveryConfig {
  return loadConfig(discoveryConfigSchema as any, process.env as Record<string, string | undefined>)
}
