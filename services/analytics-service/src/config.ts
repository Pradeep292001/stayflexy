export interface Config {
  port: number;
  databaseUrl: string;
  redisUrl: string;
  serviceKey: string;
  nodeEnv: string;
}

export function loadConfig(): Config {
  const databaseUrl = process.env['DATABASE_URL'];
  const redisUrl = process.env['REDIS_URL'];
  const serviceKey = process.env['SERVICE_KEY'];

  if (!databaseUrl) throw new Error('Missing required env var: DATABASE_URL');
  if (!redisUrl) throw new Error('Missing required env var: REDIS_URL');
  if (!serviceKey) throw new Error('Missing required env var: SERVICE_KEY');

  return {
    port: parseInt(process.env['PORT'] ?? '3008', 10),
    databaseUrl,
    redisUrl,
    serviceKey,
    nodeEnv: process.env['NODE_ENV'] ?? 'development',
  };
}
