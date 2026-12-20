import { and, eq, sql } from "drizzle-orm";
import { normalizeScope } from "../core/scope.js";
import type { SequenceStore } from "../core/types.js";
import type { AnyDocNumberSequenceTable } from "./sequence-table.js";
import { entityIdFactory } from "@eristack/primitives/entity-id";
import type { DrizzleDialect, DrizzleLikeDb } from "./types.js";

export interface CreateDrizzleSequenceStoreOptions {
  dialect: DrizzleDialect;
  db: DrizzleLikeDb;
  table: AnyDocNumberSequenceTable;
  /** Optional id factory for new sequence rows. */
  idFactory?: () => string;
}

/** Drizzle sequence store: atomic upsert-increment per (formatId, periodKey, scope). */
export function createDrizzleSequenceStore(
  options: CreateDrizzleSequenceStoreOptions,
): SequenceStore {
  const { db, table } = options;
  const idFactory = options.idFactory ?? entityIdFactory;

  async function findRow(formatId: string, periodKey: string, scope: string) {
    const rows = (await db
      .select()
      .from(table)
      .where(
        and(
          eq(table.formatId, formatId),
          eq(table.periodKey, periodKey),
          eq(table.scope, scope),
        ),
      )) as Array<Record<string, unknown>>;
    return rows[0] ?? null;
  }

  return {
    async allocateNext(input) {
      const scope = normalizeScope(input.scope);
      const { formatId, periodKey } = input;
      const now = new Date();

      const rows = (await db
        .insert(table)
        .values({
          id: idFactory(),
          formatId,
          periodKey,
          scope,
          currentValue: 1,
          updatedAt: now,
        })
        .onConflictDoUpdate({
          target: [table.formatId, table.periodKey, table.scope],
          set: {
            currentValue: sql`${table.currentValue} + 1`,
            updatedAt: now,
          },
        })
        .returning({ currentValue: table.currentValue })) as Array<{
        currentValue: number;
      }>;

      const row = rows[0];
      if (!row) {
        throw new Error("doc-number allocateNext: upsert returned no row");
      }
      return Number(row.currentValue);
    },

    async getCurrent(input) {
      const existing = await findRow(
        input.formatId,
        input.periodKey,
        normalizeScope(input.scope),
      );
      if (!existing) return null;
      return Number(existing.currentValue);
    },

    async peekNext(input) {
      const existing = await findRow(
        input.formatId,
        input.periodKey,
        normalizeScope(input.scope),
      );
      return existing ? Number(existing.currentValue) + 1 : 1;
    },
  };
}

