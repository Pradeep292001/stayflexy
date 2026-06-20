import { z } from 'zod'
import { loadConfig, baseServiceConfigSchema } from '@smartflexi/shared-config'

const recommendationConfigSchema = baseServiceConfigSchema.extend({
  PORT: z.string().default('3014').transform(Number),
  KAFKA_ENABLED: z.string().default('false').transform(v => v === 'true'),
  KAFKA_CLIENT_ID: z.string().default('recommendation-service'),
  KAFKA_GROUP_ID: z.string().default('recommendation-service-group'),
  RECOMMENDATION_CACHE_TTL_SECONDS: z.string().default('600').transform(Number),
  RATE_LIMIT_WINDOW_MS: z.string().default('60000').transform(Number),
  RATE_LIMIT_MAX_REQUESTS: z.string().default('300').transform(Number),
  SCHEDULER_INTERVAL_MS: z.string().default('3600000').transform(Number), // Hourly
})

export type RecommendationConfig = z.infer<typeof recommendationConfigSchema>

export function loadRecommendationConfig(): RecommendationConfig {
  return loadConfig(recommendationConfigSchema as any, process.env as Record<string, string | undefined>)
}
