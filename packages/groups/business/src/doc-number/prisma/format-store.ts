import type { PrismaClientLike } from "@eristack/prisma";
import type { FormatRecord, FormatStore, ResetPeriod } from "../core/types.js";

export type EristackDocNumberFormatRow = {
  id: string;
  entityKey: string;
  pattern: string;
  reset: string;
  prefix: string | null;
  timezone: string | null;
  active: boolean;
  createdAt: bigint;
  updatedAt: bigint;
};

export type EristackDocNumberFormatDelegate = {
  findUnique(args: { where: { id: string } }): Promise<EristackDocNumberFormatRow | null>;
  findMany(args: {
    where: { entityKey?: string; active?: boolean };
  }): Promise<EristackDocNumberFormatRow[]>;
  create(args: { data: EristackDocNumberFormatRow }): Promise<unknown>;
  update(args: {
    where: { id: string };
    data: Omit<EristackDocNumberFormatRow, "id" | "createdAt">;
  }): Promise<unknown>;
};

export type DocNumberFormatPrismaClient = PrismaClientLike & {
  eristackDocNumberFormat: EristackDocNumberFormatDelegate;
};

function toMs(value: Date): number {
  return value.getTime();
}

function toRecord(row: EristackDocNumberFormatRow): FormatRecord {
  return {
    id: row.id,
    entityKey: row.entityKey,
    pattern: row.pattern,
    reset: row.reset as ResetPeriod,
    prefix: row.prefix ?? undefined,
    timezone: row.timezone ?? undefined,
    active: row.active,
    createdAt: new Date(Number(row.createdAt)),
    updatedAt: new Date(Number(row.updatedAt)),
  };
}

export function createPrismaFormatStore(
  prisma: DocNumberFormatPrismaClient,
): FormatStore {
  return {
    async save(record) {
      const existing = await prisma.eristackDocNumberFormat.findUnique({
        where: { id: record.id },
      });
      if (existing) {
        await prisma.eristackDocNumberFormat.update({
          where: { id: record.id },
          data: {
            entityKey: record.entityKey,
            pattern: record.pattern,
            reset: record.reset,
            prefix: record.prefix ?? null,
            timezone: record.timezone ?? null,
            active: record.active,
            updatedAt: BigInt(toMs(record.updatedAt)),
          },
        });
        return;
      }
      await prisma.eristackDocNumberFormat.create({
        data: {
          id: record.id,
          entityKey: record.entityKey,
          pattern: record.pattern,
          reset: record.reset,
          prefix: record.prefix ?? null,
          timezone: record.timezone ?? null,
          active: record.active,
          createdAt: BigInt(toMs(record.createdAt)),
          updatedAt: BigInt(toMs(record.updatedAt)),
        },
      });
    },

    async findById(id) {
      const row = await prisma.eristackDocNumberFormat.findUnique({
        where: { id },
      });
      return row ? toRecord(row) : null;
    },

    async findActiveByEntityKey(entityKey) {
      const rows = await prisma.eristackDocNumberFormat.findMany({
        where: { entityKey, active: true },
      });
      const sorted = rows
        .map(toRecord)
        .sort((a, b) => b.updatedAt.getTime() - a.updatedAt.getTime());
      return sorted[0] ?? null;
    },

    async listByEntityKey(entityKey) {
      const rows = await prisma.eristackDocNumberFormat.findMany({
        where: { entityKey },
      });
      return rows
        .map(toRecord)
        .sort((a, b) => b.updatedAt.getTime() - a.updatedAt.getTime());
    },
  };
}