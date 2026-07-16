import { PrismaClient } from '@prisma/client';

/**
 * Single shared Prisma client for the process. Import `prisma` anywhere you
 * need database access.
 */
export const prisma = new PrismaClient();

export async function disconnectDb(): Promise<void> {
  await prisma.$disconnect();
}
