/** Structural Prisma client surface adapters may depend on — never import app-generated clients. */
export type PrismaClientLike = {
  $transaction: <T>(
    fn: (tx: PrismaTransactionClient) => Promise<T>,
    options?: { maxWait?: number; timeout?: number },
  ) => Promise<T>;
  $queryRaw?: (...args: unknown[]) => Promise<unknown>;
  $executeRaw?: (...args: unknown[]) => Promise<unknown>;
  $disconnect: () => Promise<void>;
};

export type PrismaTransactionClient = PrismaClientLike;

export type PrismaClientConstructor<T extends PrismaClientLike = PrismaClientLike> = new (options?: {
  adapter?: unknown;
}) => T;