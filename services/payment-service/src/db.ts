import { PrismaClient } from '@prisma/client';

let _db: PrismaClient | null = null;

export function getDb(): PrismaClient {
  if (!_db) {
    _db = new PrismaClient({
      log:
        process.env['NODE_ENV'] === 'development' ? ['query', 'error', 'warn'] : ['error'],
    });
  }
  return _db;
}

export async function disconnectDb(): Promise<void> {
  if (_db) {
    await _db.$disconnect();
    _db = null;
  }
}
