export interface AuthServiceConfig {
  port: number;
  environment: string;
  databaseUrl: string;
  redisUrl: string;
  jwtSecret: string;
  jwtAccessExpiresIn: string;
  jwtRefreshExpiresIn: string;
  bcryptRounds: number;
  serviceKey: string;
}

export function loadConfig(): AuthServiceConfig {
  const required = [
    'DATABASE_URL',
    'REDIS_URL',
    'JWT_SECRET',
    'SERVICE_KEY',
  ] as const;

  for (const key of required) {
    if (!process.env[key]) {
      throw new Error(`Missing required environment variable: ${key}`);
    }
  }

  return {
    port: parseInt(process.env['PORT'] ?? '3001', 10),
    environment: process.env['NODE_ENV'] ?? 'development',
    databaseUrl: process.env['DATABASE_URL'] as string,
    redisUrl: process.env['REDIS_URL'] as string,
    jwtSecret: process.env['JWT_SECRET'] as string,
    jwtAccessExpiresIn: process.env['JWT_ACCESS_TOKEN_EXPIRES_IN'] ?? '15m',
    jwtRefreshExpiresIn: process.env['JWT_REFRESH_TOKEN_EXPIRES_IN'] ?? '7d',
    bcryptRounds: parseInt(process.env['BCRYPT_ROUNDS'] ?? '12', 10),
    serviceKey: process.env['SERVICE_KEY'] as string,
  };
}
