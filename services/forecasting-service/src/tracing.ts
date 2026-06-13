import { initTracer } from '@stayflexi/shared-observability'
initTracer('forecasting-service', { enabled: process.env['OTEL_ENABLED'] !== 'false' })
