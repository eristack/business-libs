import {
  resolvePrismaProvider,
  runInTransaction,
  toPrismaIsoTimestamp,
  type AppDbDialect,
  type PrismaClientLike,
  type PrismaTransactionClient,
} from "@eristack/prisma";
import { StaleEpochError } from "../core/errors.js";
import type { EpochScope, EpochStore, EpochValue } from "../core/types.js";

export type PrismaEpochStoreOptions = {
  provider?: AppDbDialect;
};

export type EristackEpochCounterRow = {
  scope: string;
  value: number;
  updatedAt: string | null;
};

export type EristackEpochCounterDelegate = {
  findUnique(args: {
    where: { scope: string };
  }): Promise<EristackEpochCounterRow | null>;
  findMany(args: {
    where: { scope: { in: string[] } };
  }): Promise<Pick<EristackEpochCounterRow, "scope" | "value">[]>;
  upsert(args: {
    where: { scope: string };
    create: { scope: string; value: number; updatedAt?: Date | string | null };
    update: { value: { increment: number }; updatedAt?: Date | string | null };
  }): Promise<Pick<EristackEpochCounterRow, "value">>;
  updateMany(args: {
    where: { scope: string; value?: number };
    data: { value: number; updatedAt?: Date | string | null };
  }): Promise<{ count: number }>;
};

export type EpochPrismaClient = PrismaClientLike & {
  eristackEpochCounter: EristackEpochCounterDelegate;
};

async function readCounter(
  client: EpochPrismaClient,
  scope: EpochScope,
): Promise<EpochValue> {
  const row = await client.eristackEpochCounter.findUnique({ where: { scope } });
  return row?.value ?? 0;
}

export function createPrismaEpochStore(
  prisma: EpochPrismaClient,
  options?: PrismaEpochStoreOptions,
): EpochStore {
  const provider = resolvePrismaProvider(prisma, options?.provider);
  const writeUpdatedAt = () => toPrismaIsoTimestamp(new Date().toISOString(), provider);

  return {
    get(scope) {
      return readCounter(prisma, scope);
    },

    async getMany(scopes) {
      if (scopes.length === 0) return {};
      const rows = await prisma.eristackEpochCounter.findMany({
        where: { scope: { in: scopes } },
      });
      const out: Record<EpochScope, EpochValue> = {};
      for (const scope of scopes) out[scope] = 0;
      for (const row of rows) {
        out[row.scope] = row.value;
      }
      return out;
    },

    async bump(scope, input = {}) {
      const by = input.by ?? 1;

      if (input.expected !== undefined) {
        const expected = input.expected;
        return runInTransaction(prisma, async (tx: PrismaTransactionClient) => {
          const client = tx as EpochPrismaClient;
          const current = await readCounter(client, scope);
          if (expected !== current) {
            throw new StaleEpochError(scope, expected, current);
          }
          const next = current + by;
          const updated = await client.eristackEpochCounter.updateMany({
            where: { scope, value: expected },
            data: { value: next, updatedAt: writeUpdatedAt() },
          });
          if (updated.count === 0) {
            const latest = await readCounter(client, scope);
            throw new StaleEpochError(scope, expected, latest);
          }
          return next;
        });
      }

      return runInTransaction(prisma, async (tx: PrismaTransactionClient) => {
        const client = tx as EpochPrismaClient;
        const result = await client.eristackEpochCounter.upsert({
          where: { scope },
          create: { scope, value: by, updatedAt: writeUpdatedAt() },
          update: { value: { increment: by }, updatedAt: writeUpdatedAt() },
        });
        return result.value;
      });
    },
  };
}