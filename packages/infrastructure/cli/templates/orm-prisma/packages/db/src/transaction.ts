import { runInTransaction } from "@eristack/prisma";
import type { AppPrisma } from "./client.js";

export async function withTransaction<T>(
  prisma: AppPrisma,
  work: (tx: AppPrisma) => Promise<T>,
): Promise<T> {
  return runInTransaction(prisma, async (tx) => work(tx as AppPrisma));
}
