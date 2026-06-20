import Redis from 'ioredis';
import { randomUUID } from 'crypto';

export class HotelEventPublisher {
  constructor(private readonly redis: Redis) {}

  private async publish(
    eventType: string,
    aggregateId: string,
    aggregateType: string,
    organizationId: string,
    payload: Record<string, unknown>,
  ): Promise<void> {
    const event: Record<string, string> = {
      eventId: randomUUID(),
      eventType,
      aggregateId,
      aggregateType,
      organizationId,
      timestamp: new Date().toISOString(),
      version: '1',
      payload: JSON.stringify(payload),
    };

    const args: string[] = [];
    for (const [k, v] of Object.entries(event)) {
      args.push(k, v);
    }

    await this.redis.xadd(`smartflexi:events:${eventType}`, '*', ...args);
  }

  async hotelCreated(
    hotelId: string,
    organizationId: string,
    name: string,
    slug: string,
  ): Promise<void> {
    await this.publish('hotel.created', hotelId, 'Hotel', organizationId, {
      hotelId,
      organizationId,
      name,
      slug,
    });
  }

  async hotelUpdated(hotelId: string, organizationId: string): Promise<void> {
    await this.publish('hotel.updated', hotelId, 'Hotel', organizationId, {
      hotelId,
      organizationId,
    });
  }

  async hotelStatusChanged(
    hotelId: string,
    organizationId: string,
    status: string,
  ): Promise<void> {
    await this.publish(
      'hotel.status_changed',
      hotelId,
      'Hotel',
      organizationId,
      { hotelId, organizationId, status },
    );
  }

  async roomCreated(
    roomId: string,
    hotelId: string,
    organizationId: string,
    roomNumber: string,
  ): Promise<void> {
    await this.publish('room.created', roomId, 'Room', organizationId, {
      roomId,
      hotelId,
      organizationId,
      roomNumber,
    });
  }

  async roomTypeCreated(
    roomTypeId: string,
    hotelId: string,
    organizationId: string,
    name: string,
  ): Promise<void> {
    await this.publish(
      'room_type.created',
      roomTypeId,
      'RoomType',
      organizationId,
      { roomTypeId, hotelId, organizationId, name },
    );
  }
}
