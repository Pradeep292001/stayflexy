export interface Config {
  port: number;
  nodeEnv: string;
  databaseUrl: string;
  redisUrl: string;
  serviceKey: string;
  serviceName: string;
}

export function loadConfig(): Config {
  const databaseUrl = process.env['DATABASE_URL'];
  if (!databaseUrl) {
    throw new Error('DATABASE_URL environment variable is required');
  }

  const serviceKey = process.env['SERVICE_KEY'];
  if (!serviceKey) {
    throw new Error('SERVICE_KEY environment variable is required');
  }

  return {
    port: parseInt(process.env['PORT'] ?? '3006', 10),
    nodeEnv: process.env['NODE_ENV'] ?? 'development',
    databaseUrl,
    redisUrl: process.env['REDIS_URL'] ?? 'redis://localhost:6379',
    serviceKey,
    serviceName: 'payment-service',
  };
}
