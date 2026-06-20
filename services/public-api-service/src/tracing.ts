import { initTracer } from '@smartflexi/shared-observability'
initTracer('local', { enabled: process.env['OTEL_ENABLED'] === 'true' })
