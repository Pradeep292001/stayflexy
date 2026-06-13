import { PrismaClient } from '@prisma/client';

let instance: PrismaClient | null = null;

export function getDb(): PrismaClient {
  if (!instance) {
    instance = new PrismaClient();
  }
  return instance;
}
