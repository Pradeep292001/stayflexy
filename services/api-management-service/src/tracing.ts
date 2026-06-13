import { initTracer } from '@stayflexi/shared-observability'
initTracer('api-management-service', { enabled: process.env['OTEL_ENABLED'] !== 'false' })
