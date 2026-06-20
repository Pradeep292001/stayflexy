import Redis from 'ioredis';
import { randomUUID } from 'crypto';

export class OrgEventPublisher {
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

  async organizationCreated(
    organizationId: string,
    name: string,
    ownerId: string,
    plan: string,
  ): Promise<void> {
    await this.publish(
      'organization.created',
      organizationId,
      'Organization',
      organizationId,
      { organizationId, name, ownerId, plan },
    );
  }

  async memberAdded(
    organizationId: string,
    userId: string,
    addedBy: string,
  ): Promise<void> {
    await this.publish(
      'organization.member.added',
      organizationId,
      'Organization',
      organizationId,
      { organizationId, userId, addedBy },
    );
  }

  async memberRemoved(
    organizationId: string,
    userId: string,
    removedBy: string,
  ): Promise<void> {
    await this.publish(
      'organization.member.removed',
      organizationId,
      'Organization',
      organizationId,
      { organizationId, userId, removedBy },
    );
  }

  async roleCreated(
    roleId: string,
    organizationId: string,
    name: string,
  ): Promise<void> {
    await this.publish(
      'organization.role.created',
      roleId,
      'Role',
      organizationId,
      { roleId, organizationId, name },
    );
  }
}
