export interface Config {
  port: number;
  nodeEnv: string;
  databaseUrl: string;
  redisUrl: string;
  serviceName: string;
}

export function loadConfig(): Config {
  const databaseUrl = process.env['DATABASE_URL'];
  if (!databaseUrl) {
    throw new Error('DATABASE_URL environment variable is required');
  }

  const redisUrl = process.env['REDIS_URL'];
  if (!redisUrl) {
    throw new Error('REDIS_URL environment variable is required');
  }

  return {
    port: parseInt(process.env['PORT'] ?? '3004', 10),
    nodeEnv: process.env['NODE_ENV'] ?? 'development',
    databaseUrl,
    redisUrl,
    serviceName: 'inventory-service',
  };
}
