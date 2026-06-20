import { IEventPublisher } from '@smartflexi/shared-events';

export class DeviceEventPublisher {
  constructor(private readonly publisher: IEventPublisher) {}

  async publishDeviceRegistered(
    deviceId: string,
    userId: string,
    organizationId: string,
    deviceType: string,
    deviceToken: string | null,
    correlationId?: string
  ): Promise<void> {
    await this.publisher.publish('device.registered', {
      eventType: 'device.registered',
      aggregateId: deviceId,
      aggregateType: 'Device',
      organizationId,
      correlationId,
      payload: {
        deviceId,
        userId,
        organizationId,
        deviceType,
        deviceToken,
      },
    });
  }

  async publishDeviceRevoked(
    deviceId: string,
    userId: string,
    organizationId: string,
    correlationId?: string
  ): Promise<void> {
    await this.publisher.publish('device.revoked', {
      eventType: 'device.revoked',
      aggregateId: deviceId,
      aggregateType: 'Device',
      organizationId,
      correlationId,
      payload: {
        deviceId,
        userId,
        organizationId,
      },
    });
  }
}
