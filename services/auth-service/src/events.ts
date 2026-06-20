import Redis from 'ioredis';
import { randomUUID } from 'crypto';

export class AuthEventPublisher {
  constructor(private readonly redis: Redis) {}

  private async publish(
    eventType: string,
    aggregateId: string,
    organizationId: string,
    payload: Record<string, unknown>,
  ): Promise<void> {
    const event: Record<string, string> = {
      eventId: randomUUID(),
      eventType,
      aggregateId,
      aggregateType: 'User',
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

  async userRegistered(
    userId: string,
    email: string,
    organizationId: string,
    primaryRole: string,
  ): Promise<void> {
    await this.publish('user.registered', userId, organizationId, {
      userId,
      email,
      organizationId,
      primaryRole,
    });
  }

  async loginSuccess(
    userId: string,
    email: string,
    organizationId: string,
    ipAddress: string,
  ): Promise<void> {
    await this.publish('user.login_success', userId, organizationId, {
      userId,
      email,
      organizationId,
      ipAddress,
    });
  }

  async tokenRefreshed(userId: string, organizationId: string): Promise<void> {
    await this.publish('user.token_refreshed', userId, organizationId, {
      userId,
      organizationId,
    });
  }

  async userLoggedOut(userId: string, organizationId: string): Promise<void> {
    await this.publish('user.logout', userId, organizationId, {
      userId,
      organizationId,
    });
  }
}
