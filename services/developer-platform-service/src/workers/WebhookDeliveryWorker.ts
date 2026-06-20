import type { Kafka, Consumer } from 'kafkajs'
import type { PrismaClient } from '@smartflexi/shared-database'
import type { IEventPublisher } from '@smartflexi/shared-events'
import type { Logger } from '@smartflexi/shared-logger'
import type Redis from 'ioredis'
import { createHmac } from 'crypto'
import http from 'http'
import https from 'https'
import { URL } from 'url'

export class WebhookDeliveryWorker {
  private consumer: Consumer | null = null
  private isRunning = false

  constructor(
    private readonly logger: Logger,
    private readonly kafka: Kafka,
    private readonly db: PrismaClient,
    private readonly redis: Redis,
    private readonly eventPublisher: IEventPublisher,
    private readonly groupId: string,
  ) {}

  async start(): Promise<void> {
    this.consumer = this.kafka.consumer({ groupId: this.groupId })
    await this.consumer.connect()
    await this.consumer.subscribe({
      topics: ['booking.events', 'payment.events', 'hotel.events'],
      fromBeginning: false,
    })

    this.isRunning = true

    await this.consumer.run({
      eachMessage: async ({ topic, message }) => {
        const raw = message.value?.toString()
        if (!raw) return

        let envelope: any
        try {
          envelope = JSON.parse(raw)
        } catch {
          return
        }

        const eventId = envelope.eventId || envelope.id
        const eventType = envelope.eventType
        const organizationId = envelope.organizationId
        const payload = envelope.payload

        if (!organizationId || !eventType || !eventId) return

        try {
          // Find all active subscriptions for this organization and eventType
          const subscriptions = await (this.db as any).webhookSubscription.findMany({
            where: {
              organizationId,
              status: 'ACTIVE',
              eventTypes: { has: eventType },
            }
          })

          for (const sub of subscriptions) {
            await this.deliverWebhookWithRetry(sub, eventId, eventType, payload)
          }
        } catch (err) {
          this.logger.error({ err, eventId, eventType }, 'Error routing webhook event')
        }
      }
    })

    this.logger.info('Webhook delivery worker started successfully')
  }

  async stop(): Promise<void> {
    this.isRunning = false
    await this.consumer?.disconnect().catch(() => {})
    this.consumer = null
  }

  private async deliverWebhookWithRetry(sub: any, eventId: string, eventType: string, payload: any): Promise<void> {
    const dedupKey = `webhook:dedup:${eventId}:${sub.id}`
    const acquired = await this.redis.set(dedupKey, '1', 'EX', 86400, 'NX')
    if (!acquired) {
      this.logger.warn({ eventId, subscriptionId: sub.id }, 'Discarding duplicate webhook delivery')
      return
    }

    let attempt = 0
    const maxAttempts = 5
    let success = false
    let lastStatusCode: number | null = null
    let lastResponseBody = ''

    // Create a delivery log in pending state
    const logRecord = await (this.db as any).webhookDeliveryLog.create({
      data: {
        organizationId: sub.organizationId,
        subscriptionId: sub.id,
        eventType,
        payload: payload || {},
        deliveryStatus: 'RETRYING',
        retryCount: 0,
      }
    })

    while (attempt < maxAttempts && !success && this.isRunning) {
      attempt++
      const timestamp = Date.now().toString()
      const signedPayload = JSON.stringify(payload || {})
      const signaturePayload = `${timestamp}.${signedPayload}`
      const signature = createHmac('sha256', sub.secretKey).update(signaturePayload).digest('hex')

      try {
        const result = await this.sendHttpRequest(sub.targetUrl, signedPayload, {
          'Content-Type': 'application/json',
          'X-Webhook-Signature': signature,
          'X-Webhook-Timestamp': timestamp,
          'X-Webhook-Event': eventType,
        })

        success = result.statusCode >= 200 && result.statusCode < 300
        lastStatusCode = result.statusCode
        lastResponseBody = result.responseBody
      } catch (err: any) {
        lastStatusCode = 500
        lastResponseBody = err.message || 'HTTP Request Failed'
      }

      if (!success && attempt < maxAttempts) {
        // Exponential backoff: 1s, 2s, 4s, 8s
        const backoffMs = Math.pow(2, attempt - 1) * 1000
        await new Promise(resolve => setTimeout(resolve, backoffMs))
      }
    }

    // Update final delivery log status
    await (this.db as any).webhookDeliveryLog.update({
      where: { id: logRecord.id },
      data: {
        statusCode: lastStatusCode,
        responseBody: lastResponseBody.substring(0, 1000), // Limit size
        deliveryStatus: success ? 'SUCCESS' : 'FAILED',
        retryCount: attempt - 1,
        attemptedAt: new Date(),
      }
    })

    // Publish audit event to Kafka
    await this.eventPublisher.publish('webhook.events', {
      eventType: 'webhook.delivered',
      aggregateId: logRecord.id,
      aggregateType: 'WebhookDelivery',
      organizationId: sub.organizationId,
      payload: {
        timestamp: new Date().toISOString(),
        subscriptionId: sub.id,
        deliveryId: logRecord.id,
        eventType,
        status: success ? 'SUCCESS' : 'FAILED',
        attempts: attempt,
      }
    })
  }

  private sendHttpRequest(targetUrl: string, body: string, headers: Record<string, string>): Promise<{ statusCode: number; responseBody: string }> {
    return new Promise((resolve, reject) => {
      const parsedUrl = new URL(targetUrl)
      const isHttps = parsedUrl.protocol === 'https:'
      const requestLib = isHttps ? https : http

      const options = {
        method: 'POST',
        hostname: parsedUrl.hostname,
        port: parsedUrl.port || (isHttps ? 443 : 80),
        path: parsedUrl.pathname + parsedUrl.search,
        headers: {
          ...headers,
          'Content-Length': Buffer.byteLength(body),
        },
        timeout: 5000,
      }

      const req = requestLib.request(options, (res) => {
        let responseBody = ''
        res.setEncoding('utf8')
        res.on('data', (chunk) => {
          responseBody += chunk
        })
        res.on('end', () => {
          resolve({
            statusCode: res.statusCode || 500,
            responseBody,
          })
        })
      })

      req.on('error', (e) => {
        reject(e)
      })

      req.on('timeout', () => {
        req.destroy()
        reject(new Error('Request Timeout'))
      })

      req.write(body)
      req.end()
    })
  }
}
