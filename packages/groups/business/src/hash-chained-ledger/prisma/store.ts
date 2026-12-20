import {
  runInTransaction,
  type PrismaClientLike,
  type PrismaTransactionClient,
} from "@eristack/prisma";
import type {
  ChainId,
  LedgerEntry,
  LedgerEntryStore,
  LedgerSnapshot,
} from "../core/types.js";

export type EristackHclEntryRow = {
  id: string;
  chainId: string;
  sequence: number;
  openingBalance: string;
  inAmount: string;
  outAmount: string;
  adjustment: string;
  closingBalance: string;
  entryType: string;
  entryTypeId: string;
  occurredAt: string;
  prevHash: string | null;
  entryHash: string;
  metaJson: string | null;
  idempotencyKey: string | null;
};

export type EristackHclSnapshotRow = {
  chainId: string;
  sequence: number;
  balance: string;
  entryHash: string;
  updatedAt: string;
};

export type EristackHclEntryDelegate = {
  findMany(args: {
    where: { chainId: string };
    orderBy: { sequence: "asc" | "desc" };
    take?: number;
  }): Promise<EristackHclEntryRow[]>;
  findFirst(args: {
    where: { chainId: string; idempotencyKey?: string };
  }): Promise<EristackHclEntryRow | null>;
  create(args: { data: EristackHclEntryRow }): Promise<unknown>;
};

export type EristackHclSnapshotDelegate = {
  findFirst(args: {
    where: { chainId: string };
  }): Promise<EristackHclSnapshotRow | null>;
  deleteMany(args: { where: { chainId: string } }): Promise<{ count: number }>;
  create(args: { data: EristackHclSnapshotRow }): Promise<unknown>;
};

export type HashChainedLedgerPrismaClient = PrismaClientLike & {
  eristackHclEntry: EristackHclEntryDelegate;
  eristackHclSnapshot: EristackHclSnapshotDelegate;
};

function rowToEntry(row: EristackHclEntryRow): LedgerEntry {
  return {
    id: row.id,
    chainId: row.chainId,
    sequence: row.sequence,
    openingBalance: row.openingBalance,
    inAmount: row.inAmount,
    outAmount: row.outAmount,
    adjustment: row.adjustment,
    closingBalance: row.closingBalance,
    entryType: row.entryType,
    entryTypeId: row.entryTypeId,
    occurredAt: row.occurredAt,
    prevHash: row.prevHash,
    entryHash: row.entryHash,
    meta: row.metaJson
      ? (JSON.parse(row.metaJson) as Record<string, unknown>)
      : undefined,
    idempotencyKey: row.idempotencyKey,
  };
}

export function createPrismaLedgerStore(
  prisma: HashChainedLedgerPrismaClient,
): LedgerEntryStore {
  return {
    async listByChain(chainId: ChainId) {
      const rows = await prisma.eristackHclEntry.findMany({
        where: { chainId },
        orderBy: { sequence: "asc" },
      });
      return rows.map(rowToEntry);
    },

    async findByIdempotencyKey(chainId: ChainId, idempotencyKey: string) {
      const row = await prisma.eristackHclEntry.findFirst({
        where: { chainId, idempotencyKey },
      });
      return row ? rowToEntry(row) : null;
    },

    async getTip(chainId: ChainId) {
      const rows = await prisma.eristackHclEntry.findMany({
        where: { chainId },
        orderBy: { sequence: "desc" },
        take: 1,
      });
      const row = rows[0];
      return row ? rowToEntry(row) : null;
    },

    async append(entry: LedgerEntry) {
      await prisma.eristackHclEntry.create({
        data: {
          id: entry.id,
          chainId: entry.chainId,
          sequence: entry.sequence,
          openingBalance: entry.openingBalance,
          inAmount: entry.inAmount,
          outAmount: entry.outAmount,
          adjustment: entry.adjustment,
          closingBalance: entry.closingBalance,
          entryType: entry.entryType,
          entryTypeId: entry.entryTypeId,
          occurredAt: entry.occurredAt,
          prevHash: entry.prevHash,
          entryHash: entry.entryHash,
          metaJson: entry.meta ? JSON.stringify(entry.meta) : null,
          idempotencyKey: entry.idempotencyKey ?? null,
        },
      });
    },

    async getSnapshot(chainId: ChainId) {
      const row = await prisma.eristackHclSnapshot.findFirst({
        where: { chainId },
      });
      if (!row) return null;
      return {
        chainId: row.chainId,
        sequence: row.sequence,
        balance: row.balance,
        entryHash: row.entryHash,
        updatedAt: row.updatedAt,
      } satisfies LedgerSnapshot;
    },

    async upsertSnapshot(snapshot: LedgerSnapshot) {
      await runInTransaction(prisma, async (tx: PrismaTransactionClient) => {
        const client = tx as HashChainedLedgerPrismaClient;
        await client.eristackHclSnapshot.deleteMany({
          where: { chainId: snapshot.chainId },
        });
        await client.eristackHclSnapshot.create({
          data: {
            chainId: snapshot.chainId,
            sequence: snapshot.sequence,
            balance: snapshot.balance,
            entryHash: snapshot.entryHash,
            updatedAt: snapshot.updatedAt,
          },
        });
      });
    },
  };
}