import type { AppDbDialect } from "@eristack/prisma";
import {
  runInTransaction,
  type PrismaClientLike,
  type PrismaTransactionClient,
} from "@eristack/prisma";
import { generatePrismaEntityId } from "@eristack/primitives/entity-id/prisma";
import { normalizeScope } from "../core/scope.js";
import type { SequenceStore } from "../core/types.js";

export type EristackDocNumberSequenceRow = {
  id: string;
  formatId: string;
  periodKey: string;
  scope: string;
  currentValue: number;
  updatedAt: Date;
};

export type EristackDocNumberSequenceDelegate = {
  findFirst(args: {
    where: { formatId: string; periodKey: string; scope: string };
  }): Promise<EristackDocNumberSequenceRow | null>;
  upsert(args: {
    where: {
      formatId_periodKey_scope: {
        formatId: string;
        periodKey: string;
        scope: string;
      };
    };
    create: EristackDocNumberSequenceRow;
    update: { currentValue: { increment: number }; updatedAt: Date };
  }): Promise<Pick<EristackDocNumberSequenceRow, "currentValue">>;
};

export type DocNumberSequencePrismaClient = PrismaClientLike & {
  eristackDocNumberSequence: EristackDocNumberSequenceDelegate;
};

export interface CreatePrismaSequenceStoreOptions {
  prisma: DocNumberSequencePrismaClient;
  idFactory?: () => string;
  provider?: AppDbDialect;
}

/** Prisma sequence store: atomic upsert-increment per (formatId, periodKey, scope). */
export function createPrismaSequenceStore(
  options: CreatePrismaSequenceStoreOptions | DocNumberSequencePrismaClient,
): SequenceStore {
  const prisma =
    "prisma" in options ? options.prisma : (options as DocNumberSequencePrismaClient);
  const idFactory =
    "prisma" in options
      ? (options.idFactory ?? generatePrismaEntityId)
      : generatePrismaEntityId;
  async function findRow(formatId: string, periodKey: string, scope: string) {
    return prisma.eristackDocNumberSequence.findFirst({
      where: { formatId, periodKey, scope },
    });
  }

  return {
    async allocateNext(input) {
      const scope = normalizeScope(input.scope);
      const { formatId, periodKey } = input;
      const updatedAt = new Date();

      return runInTransaction(prisma, async (tx: PrismaTransactionClient) => {
        const client = tx as DocNumberSequencePrismaClient;
        const row = await client.eristackDocNumberSequence.upsert({
          where: {
            formatId_periodKey_scope: { formatId, periodKey, scope },
          },
          create: {
            id: idFactory(),
            formatId,
            periodKey,
            scope,
            currentValue: 1,
            updatedAt,
          },
          update: {
            currentValue: { increment: 1 },
            updatedAt,
          },
        });
        return row.currentValue;
      });
    },

    async getCurrent(input) {
      const existing = await findRow(
        input.formatId,
        input.periodKey,
        normalizeScope(input.scope),
      );
      if (!existing) return null;
      return existing.currentValue;
    },

    async peekNext(input) {
      const existing = await findRow(
        input.formatId,
        input.periodKey,
        normalizeScope(input.scope),
      );
      return existing ? existing.currentValue + 1 : 1;
    },
  };
}