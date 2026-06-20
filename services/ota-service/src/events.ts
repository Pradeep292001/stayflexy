import { Redis } from 'ioredis';
import { v4 as uuidv4 } from 'uuid';

export interface SyncCompletedPayload {
  syncJobId: string;
  hotelId: string;
  providerId: string;
  syncType: string;
  recordsProcessed: number;
  recordsFailed: number;
  durationMs: number;
}

export async function publishSyncCompleted(
  redis: Redis,
  orgId: string,
  payload: SyncCompletedPayload
): Promise<void> {
  const eventId = uuidv4();
  await redis.xadd(
    'smartflexi:events:ota.sync.completed',
    '*',
    'eventId', eventId,
    'eventType', 'ota.sync.completed',
    'aggregateId', payload.syncJobId,
    'organizationId', orgId,
    'timestamp', new Date().toISOString(),
    'version', '1',
    'payload', JSON.stringify(payload)
  );
}
