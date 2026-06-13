export interface Config {
  port: number;
  databaseUrl: string;
  redisUrl: string;
  serviceKey: string;
  nodeEnv: string;
}

export function loadConfig(): Config {
  const databaseUrl = process.env['DATABASE_URL'];
  const serviceKey = process.env['SERVICE_KEY'];

  if (!databaseUrl) throw new Error('Missing required env var: DATABASE_URL');
  if (!serviceKey) throw new Error('Missing required env var: SERVICE_KEY');

  return {
    port: parseInt(process.env['PORT'] ?? '3009', 10),
    databaseUrl,
    redisUrl: process.env['REDIS_URL'] ?? 'redis://localhost:6379',
    serviceKey,
    nodeEnv: process.env['NODE_ENV'] ?? 'development',
  };
}
