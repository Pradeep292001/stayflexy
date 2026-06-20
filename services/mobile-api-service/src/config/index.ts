import { z } from 'zod'
import { loadConfig, baseServiceConfigSchema } from '@smartflexi/shared-config'

const mobileApiConfigSchema = baseServiceConfigSchema.extend({
  PORT: z.string().default('3024').transform(Number),
  KAFKA_ENABLED: z.string().default('false').transform(v => v === 'true'),
  KAFKA_CLIENT_ID: z.string().default('mobile-api-service'),
})

export type MobileApiConfig = z.infer<typeof mobileApiConfigSchema>

export function loadMobileApiConfig(): MobileApiConfig {
  return loadConfig(mobileApiConfigSchema as any, process.env as Record<string, string | undefined>)
}
