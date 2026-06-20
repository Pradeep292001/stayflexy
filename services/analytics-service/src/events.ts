import { Redis } from 'ioredis';
import { v4 as uuidv4 } from 'uuid';

export class EventPublisher {
  constructor(private readonly redis: Redis) {}

  async publish(
    eventType: string,
    aggregateId: string,
    aggregateType: string,
    organizationId: string,
    payload: Record<string, unknown>
  ): Promise<void> {
    const eventId = uuidv4();
    await this.redis.xadd(
      `smartflexi:events:${eventType}`,
      '*',
      'eventId', eventId,
      'eventType', eventType,
      'aggregateId', aggregateId,
      'aggregateType', aggregateType,
      'organizationId', organizationId,
      'timestamp', new Date().toISOString(),
      'version', '1',
      'payload', JSON.stringify(payload)
    );
  }
}

let publisher: EventPublisher | undefined;

export function getEventPublisher(redis: Redis): EventPublisher {
  if (!publisher) {
    publisher = new EventPublisher(redis);
  }
  return publisher;
}
