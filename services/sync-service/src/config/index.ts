import { z } from 'zod'
import { loadConfig, baseServiceConfigSchema } from '@smartflexi/shared-config'

const syncConfigSchema = baseServiceConfigSchema.extend({
  PORT: z.string().default('3021').transform(Number),
  KAFKA_ENABLED: z.string().default('false').transform(v => v === 'true'),
  KAFKA_CLIENT_ID: z.string().default('sync-service'),
})

export type SyncConfig = z.infer<typeof syncConfigSchema>

export function loadSyncConfig(): SyncConfig {
  return loadConfig(syncConfigSchema as any, process.env as Record<string, string | undefined>)
}
