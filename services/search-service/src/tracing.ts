import { initTracer } from '@stayflexi/shared-observability'
initTracer('search-service', { enabled: process.env['OTEL_ENABLED'] !== 'false' })
