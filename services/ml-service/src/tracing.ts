import { initTracer } from '@stayflexi/shared-observability'
initTracer('ml-service', { enabled: process.env['OTEL_ENABLED'] !== 'false' })
