import {
  runInTransaction,
  type PrismaClientLike,
  type PrismaTransactionClient,
} from "@eristack/prisma";
import type { ModifierKind } from "../core/modifier.js";
import type {
  PricingFieldValue,
  PricingLineRecord,
  PricingLineStore,
  PricingModifierRecord,
} from "../core/stores/types.js";
import {
  pricingFieldsFromRow,
  qupsPatchFromRecord,
} from "../drizzle/line-store.js";

export type QupsLineRow = Record<string, unknown>;

export type InjectableLineDelegate = {
  findUnique(args: { where: Record<string, unknown> }): Promise<QupsLineRow | null>;
  findMany(args: { where: Record<string, unknown> }): Promise<QupsLineRow[]>;
  create(args: { data: Record<string, unknown> }): Promise<unknown>;
  update(args: {
    where: Record<string, unknown>;
    data: Record<string, unknown>;
  }): Promise<unknown>;
  delete(args: { where: Record<string, unknown> }): Promise<unknown>;
};

export type EristackQupsPricingLineModifierRow = {
  id: string;
  lineId: string;
  position: number;
  kind: string;
  type: string;
  percent: string | null;
  amount: string | null;
  currency: string | null;
};

export type EristackQupsPricingLineFieldValueRow = {
  lineId: string;
  fieldKey: string;
  value: string;
  currency: string | null;
};

export type QupsLineSidePrismaDelegates = {
  eristackQupsPricingLineModifier?: {
    findMany(args: { where: { lineId: string } }): Promise<
      EristackQupsPricingLineModifierRow[]
    >;
    deleteMany(args: { where: { lineId: string } }): Promise<{ count: number }>;
    createMany(args: {
      data: EristackQupsPricingLineModifierRow[];
    }): Promise<unknown>;
  };
  eristackQupsPricingLineFieldValue?: {
    findMany(args: { where: { lineId: string } }): Promise<
      EristackQupsPricingLineFieldValueRow[]
    >;
    deleteMany(args: { where: { lineId: string } }): Promise<{ count: number }>;
    createMany(args: {
      data: EristackQupsPricingLineFieldValueRow[];
    }): Promise<unknown>;
  };
};

export type QupsLinePrismaClient = PrismaClientLike &
  QupsLineSidePrismaDelegates & {
    /** App-owned line model delegate (e.g. `invoiceLine`). */
    line: InjectableLineDelegate;
  };

export interface CreatePrismaPricingLineStoreOptions {
  prisma: QupsLinePrismaClient;
  ownerKeyColumn?: string;
  idColumn?: string;
  /** Sentinel for `hasCol` when building patches (optional profileId/position/timestamps). */
  lineFieldKeys?: string[];
}

function hasKey(keys: string[] | undefined, name: string): boolean {
  return keys == null || keys.includes(name);
}

function toModifier(row: EristackQupsPricingLineModifierRow): PricingModifierRecord {
  return {
    id: row.id,
    position: row.position,
    kind: row.kind as ModifierKind,
    type: row.type as "percent" | "nominal",
    percent: row.percent ?? undefined,
    amount: row.amount ?? undefined,
    currency: row.currency ?? undefined,
  };
}

function toFieldValue(row: EristackQupsPricingLineFieldValueRow): PricingFieldValue {
  return {
    fieldKey: row.fieldKey,
    value: row.value,
    currency: row.currency ?? undefined,
  };
}

function qupsPatchForPrisma(
  record: PricingLineRecord,
  fieldKeys: string[] | undefined,
): Record<string, unknown> {
  const tableProxy = {
    profileId: hasKey(fieldKeys, "profileId"),
    position: hasKey(fieldKeys, "position"),
    updatedAt: hasKey(fieldKeys, "updatedAt"),
  };
  const patch = qupsPatchFromRecord(record, tableProxy);
  if (patch.updatedAt instanceof Date) {
    patch.updatedAt = patch.updatedAt.getTime();
  }
  if (patch.createdAt instanceof Date) {
    patch.createdAt = patch.createdAt.getTime();
  }
  return patch;
}

export function createPrismaPricingLineStore(
  options: CreatePrismaPricingLineStoreOptions,
): PricingLineStore {
  const {
    prisma,
    ownerKeyColumn = "ownerKey",
    idColumn = "id",
    lineFieldKeys,
  } = options;

  async function loadSide(id: string): Promise<{
    modifiers: PricingModifierRecord[];
    fieldValues: PricingFieldValue[];
  }> {
    let modList: PricingModifierRecord[] = [];
    let valueList: PricingFieldValue[] = [];

    if (prisma.eristackQupsPricingLineModifier) {
      const modRows = await prisma.eristackQupsPricingLineModifier.findMany({
        where: { lineId: id },
      });
      modList = modRows
        .map(toModifier)
        .sort((a, b) => a.position - b.position);
    }

    if (prisma.eristackQupsPricingLineFieldValue) {
      const valueRows = await prisma.eristackQupsPricingLineFieldValue.findMany(
        { where: { lineId: id } },
      );
      valueList = valueRows.map(toFieldValue);
    }

    return { modifiers: modList, fieldValues: valueList };
  }

  async function loadLine(row: QupsLineRow): Promise<PricingLineRecord> {
    const base = pricingFieldsFromRow(row, { idColumn, ownerKeyColumn });
    const side = await loadSide(base.id);
    return { ...base, ...side };
  }

  async function replaceSide(
    client: QupsLinePrismaClient,
    record: PricingLineRecord,
  ) {
    if (client.eristackQupsPricingLineModifier) {
      await client.eristackQupsPricingLineModifier.deleteMany({
        where: { lineId: record.id },
      });
      if (record.modifiers.length) {
        await client.eristackQupsPricingLineModifier.createMany({
          data: record.modifiers.map((m) => ({
            id: m.id,
            lineId: record.id,
            position: m.position,
            kind: m.kind,
            type: m.type,
            percent: m.percent ?? null,
            amount: m.amount ?? null,
            currency: m.currency ?? null,
          })),
        });
      }
    }

    if (client.eristackQupsPricingLineFieldValue) {
      await client.eristackQupsPricingLineFieldValue.deleteMany({
        where: { lineId: record.id },
      });
      if (record.fieldValues.length) {
        await client.eristackQupsPricingLineFieldValue.createMany({
          data: record.fieldValues.map((v) => ({
            lineId: record.id,
            fieldKey: v.fieldKey,
            value: v.value,
            currency: v.currency ?? null,
          })),
        });
      }
    }
  }

  return {
    async save(record) {
      await runInTransaction(prisma, async (tx: PrismaTransactionClient) => {
        const client = tx as QupsLinePrismaClient;
        const existing = await client.line.findUnique({
          where: { [idColumn]: record.id },
        });

        const patch = qupsPatchForPrisma(record, lineFieldKeys);
        patch[ownerKeyColumn] = record.ownerKey;

        if (existing) {
          await client.line.update({
            where: { [idColumn]: record.id },
            data: patch,
          });
        } else {
          const insertRow: Record<string, unknown> = {
            ...(record.rowExtras ?? {}),
            ...patch,
            [idColumn]: record.id,
            [ownerKeyColumn]: record.ownerKey,
          };
          if (
            hasKey(lineFieldKeys, "createdAt") &&
            insertRow.createdAt == null
          ) {
            insertRow.createdAt = record.createdAt.getTime();
          }
          await client.line.create({ data: insertRow });
        }

        await replaceSide(client, record);
      });
    },

    async findById(id) {
      const row = await prisma.line.findUnique({
        where: { [idColumn]: id },
      });
      return row ? loadLine(row) : null;
    },

    async listByOwnerKey(ownerKey) {
      const rows = await prisma.line.findMany({
        where: { [ownerKeyColumn]: ownerKey },
      });
      const lines = await Promise.all(rows.map(loadLine));
      return lines.sort((a, b) => (a.position ?? 0) - (b.position ?? 0));
    },

    async delete(id) {
      await runInTransaction(prisma, async (tx: PrismaTransactionClient) => {
        const client = tx as QupsLinePrismaClient;
        if (client.eristackQupsPricingLineModifier) {
          await client.eristackQupsPricingLineModifier.deleteMany({
            where: { lineId: id },
          });
        }
        if (client.eristackQupsPricingLineFieldValue) {
          await client.eristackQupsPricingLineFieldValue.deleteMany({
            where: { lineId: id },
          });
        }
        await client.line.delete({ where: { [idColumn]: id } });
      });
    },
  };
}