import Redis from 'ioredis';

export interface PaymentEventPayload {
  paymentId: string;
  bookingId: string;
  amount: number;
  currency: string;
  paymentMethod: string;
  paidAt: string;
  correlationId?: string;
}

export class EventPublisher {
  private redis: Redis;

  constructor(redisUrl: string) {
    this.redis = new Redis(redisUrl, {
      lazyConnect: true,
      maxRetriesPerRequest: 3,
    });

    this.redis.on('error', (err: Error) => {
      console.error('[EventPublisher] Redis error:', err.message);
    });
  }

  async connect(): Promise<void> {
    await this.redis.connect();
  }

  async disconnect(): Promise<void> {
    await this.redis.quit();
  }

  private async publish(stream: string, fields: Record<string, string>): Promise<void> {
    try {
      await this.redis.xadd(stream, '*', ...Object.entries(fields).flat());
    } catch (err) {
      console.error(`[EventPublisher] Failed to publish to ${stream}:`, err);
    }
  }

  async publishPaymentCompleted(payload: PaymentEventPayload): Promise<void> {
    await this.publish(`smartflexi:events:payment.completed`, {
      event: 'payment.completed',
      paymentId: payload.paymentId,
      bookingId: payload.bookingId,
      amount: String(payload.amount),
      currency: payload.currency,
      paymentMethod: payload.paymentMethod,
      paidAt: payload.paidAt,
      correlationId: payload.correlationId ?? '',
      timestamp: new Date().toISOString(),
    });
  }

  async publishRefundCompleted(payload: {
    refundId: string;
    paymentId: string;
    refundAmount: number;
    currency: string;
    correlationId?: string;
  }): Promise<void> {
    await this.publish('smartflexi:events:payment.refunded', {
      event: 'payment.refunded',
      refundId: payload.refundId,
      paymentId: payload.paymentId,
      refundAmount: String(payload.refundAmount),
      currency: payload.currency,
      correlationId: payload.correlationId ?? '',
      timestamp: new Date().toISOString(),
    });
  }
}

let publisher: EventPublisher | undefined;

export function getEventPublisher(redisUrl: string): EventPublisher {
  if (!publisher) {
    publisher = new EventPublisher(redisUrl);
  }
  return publisher;
}
