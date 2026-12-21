import type { PrismaClientLike, PrismaTransactionClient } from "./types.js";

/** Run `fn` inside `prisma.$transaction` (interactive). */
export async function runInTransaction<T>(
  prisma: PrismaClientLike,
  fn: (tx: PrismaTransactionClient) => Promise<T>,
): Promise<T> {
  return prisma.$transaction(async (tx) => fn(tx as PrismaTransactionClient));
}