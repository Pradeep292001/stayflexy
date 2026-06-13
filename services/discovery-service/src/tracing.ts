import { initTracer } from '@stayflexi/shared-observability'
initTracer('discovery-service', { enabled: process.env['OTEL_ENABLED'] !== 'false' })
