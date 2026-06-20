import Redis from 'ioredis';

export interface BookingEventPayload {
  bookingId: string;
  bookingNumber: string;
  hotelId: string;
  organizationId: string;
  correlationId?: string;
  [key: string]: string | number | boolean | undefined;
}

export interface InventoryEventPayload {
  hotelId: string;
  roomTypeId: string;
  inventoryDate: string;
  quantity: number;
  bookingId?: string;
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

  async publishBookingCreated(payload: BookingEventPayload): Promise<void> {
    await this.publish('smartflexi:events:booking.created', {
      event: 'booking.created',
      bookingId: payload.bookingId,
      bookingNumber: payload.bookingNumber,
      hotelId: payload.hotelId,
      organizationId: payload.organizationId,
      correlationId: payload.correlationId ?? '',
      timestamp: new Date().toISOString(),
    });
  }

  async publishBookingCancelled(payload: BookingEventPayload & { cancellationReason?: string }): Promise<void> {
    await this.publish('smartflexi:events:booking.cancelled', {
      event: 'booking.cancelled',
      bookingId: payload.bookingId,
      bookingNumber: payload.bookingNumber,
      hotelId: payload.hotelId,
      organizationId: payload.organizationId,
      cancellationReason: payload.cancellationReason ?? '',
      correlationId: payload.correlationId ?? '',
      timestamp: new Date().toISOString(),
    });
  }

  async publishBookingCheckedIn(payload: BookingEventPayload): Promise<void> {
    await this.publish('smartflexi:events:booking.checked_in', {
      event: 'booking.checked_in',
      bookingId: payload.bookingId,
      bookingNumber: payload.bookingNumber,
      hotelId: payload.hotelId,
      organizationId: payload.organizationId,
      correlationId: payload.correlationId ?? '',
      timestamp: new Date().toISOString(),
    });
  }

  async publishBookingCheckedOut(payload: BookingEventPayload): Promise<void> {
    await this.publish('smartflexi:events:booking.checked_out', {
      event: 'booking.checked_out',
      bookingId: payload.bookingId,
      bookingNumber: payload.bookingNumber,
      hotelId: payload.hotelId,
      organizationId: payload.organizationId,
      correlationId: payload.correlationId ?? '',
      timestamp: new Date().toISOString(),
    });
  }

  async publishInventoryReserved(payload: InventoryEventPayload): Promise<void> {
    await this.publish('smartflexi:events:inventory.reserved', {
      event: 'inventory.reserved',
      hotelId: payload.hotelId,
      roomTypeId: payload.roomTypeId,
      inventoryDate: payload.inventoryDate,
      quantity: String(payload.quantity),
      bookingId: payload.bookingId ?? '',
      correlationId: payload.correlationId ?? '',
      timestamp: new Date().toISOString(),
    });
  }

  async publishInventoryReleased(payload: InventoryEventPayload): Promise<void> {
    await this.publish('smartflexi:events:inventory.released', {
      event: 'inventory.released',
      hotelId: payload.hotelId,
      roomTypeId: payload.roomTypeId,
      inventoryDate: payload.inventoryDate,
      quantity: String(payload.quantity),
      bookingId: payload.bookingId ?? '',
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
