export interface DeviceServiceConfig {
  port: number;
  environment: string;
  databaseUrl: string;
  redisUrl: string;
  serviceKey: string;
  kafkaBrokers: string;
}

export function loadConfig(): DeviceServiceConfig {
  const required = [
    'DATABASE_URL',
    'REDIS_URL',
    'SERVICE_KEY',
  ] as const;

  for (const key of required) {
    if (!process.env[key]) {
      throw new Error(`Missing required environment variable: ${key}`);
    }
  }

  return {
    port: parseInt(process.env['PORT'] ?? '3022', 10),
    environment: process.env['NODE_ENV'] ?? 'development',
    databaseUrl: process.env['DATABASE_URL'] as string,
    redisUrl: process.env['REDIS_URL'] as string,
    serviceKey: process.env['SERVICE_KEY'] as string,
    kafkaBrokers: process.env['KAFKA_BROKERS'] ?? 'localhost:9092',
  };
}
