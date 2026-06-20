import { z } from 'zod'
import { loadConfig, baseServiceConfigSchema } from '@smartflexi/shared-config'

const apiManagementConfigSchema = baseServiceConfigSchema.extend({
  PORT: z.string().default('3018').transform(Number),
  KAFKA_ENABLED: z.string().default('false').transform(v => v === 'true'),
  KAFKA_CLIENT_ID: z.string().default('api-management-service'),
  KAFKA_GROUP_ID: z.string().default('api-management-service-group'),
  RATE_LIMIT_WINDOW_MS: z.string().default('60000').transform(Number),
  RATE_LIMIT_MAX_REQUESTS: z.string().default('500').transform(Number),
})

export type ApiManagementConfig = z.infer<typeof apiManagementConfigSchema>

export function loadApiManagementConfig(): ApiManagementConfig {
  return loadConfig(apiManagementConfigSchema as any, process.env as Record<string, string | undefined>)
}
