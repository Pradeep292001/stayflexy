import Redis from 'ioredis';

export interface InventoryReservedPayload {
  hotelId: string;
  roomTypeId: string;
  inventoryDate: string;
  quantity: number;
  bookingId?: string;
  correlationId?: string;
}

export interface InventoryReleasedPayload {
  hotelId: string;
  roomTypeId: string;
  inventoryDate: string;
  quantity: number;
  bookingId?: string;
  reason?: string;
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

  async publishInventoryReserved(payload: InventoryReservedPayload): Promise<void> {
    try {
      await this.redis.xadd(
        'smartflexi:events:inventory.reserved',
        '*',
        'event', 'inventory.reserved',
        'hotelId', payload.hotelId,
        'roomTypeId', payload.roomTypeId,
        'inventoryDate', payload.inventoryDate,
        'quantity', String(payload.quantity),
        'bookingId', payload.bookingId ?? '',
        'correlationId', payload.correlationId ?? '',
        'timestamp', new Date().toISOString(),
      );
    } catch (err) {
      console.error('[EventPublisher] Failed to publish inventory.reserved:', err);
    }
  }

  async publishInventoryReleased(payload: InventoryReleasedPayload): Promise<void> {
    try {
      await this.redis.xadd(
        'smartflexi:events:inventory.released',
        '*',
        'event', 'inventory.released',
        'hotelId', payload.hotelId,
        'roomTypeId', payload.roomTypeId,
        'inventoryDate', payload.inventoryDate,
        'quantity', String(payload.quantity),
        'bookingId', payload.bookingId ?? '',
        'reason', payload.reason ?? '',
        'correlationId', payload.correlationId ?? '',
        'timestamp', new Date().toISOString(),
      );
    } catch (err) {
      console.error('[EventPublisher] Failed to publish inventory.released:', err);
    }
  }
}

let publisher: EventPublisher | undefined;

export function getEventPublisher(redisUrl: string): EventPublisher {
  if (!publisher) {
    publisher = new EventPublisher(redisUrl);
  }
  return publisher;
}
