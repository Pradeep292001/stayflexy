import { initTracer } from '@stayflexi/shared-observability'
initTracer('developer-platform-service', { enabled: process.env['OTEL_ENABLED'] !== 'false' })
