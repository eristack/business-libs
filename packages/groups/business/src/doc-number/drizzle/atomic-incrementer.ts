import { sql } from "drizzle-orm";
import { entityIdFactory } from "@eristack/primitives/entity-id";
import { normalizeScope } from "../core/scope.js";
import type { AllocateNextInput, Incrementer } from "../core/types.js";
import type { AnyDocNumberSequenceTable } from "./sequence-table.js";
import type { DrizzleDialect, DrizzleLikeDb } from "./types.js";

export interface CreateAtomicDocNumberIncrementerOptions {
  dialect: DrizzleDialect;
  db: DrizzleLikeDb;
  table: AnyDocNumberSequenceTable;
  /** Optional id factory for new sequence rows. */
  idFactory?: () => string;
}

function assertMin(min: number): void {
  if (!Number.isInteger(min) || min < 0) {
    throw new Error("raiseDocNumberSequence: min must be a non-negative integer");
  }
}

/**
 * One-statement allocation: insert the first value or increment in place,
 * returning the result. Concurrent callers never read the same value.
 * Postgres and SQLite (and MySQL via the same Drizzle upsert) share this path.
 */
export function createAtomicDocNumberIncrementer(
  options: CreateAtomicDocNumberIncrementerOptions,
): Incrementer {
  const { db, table } = options;
  const idFactory = options.idFactory ?? entityIdFactory;

  return async ({ formatId, periodKey, scope }: AllocateNextInput) => {
    const now = new Date();
    const rows = (await db
      .insert(table)
      .values({
        id: idFactory(),
        formatId,
        periodKey,
        scope: normalizeScope(scope),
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
  };
}

/** Raise a counter to at least `min` (seeding from issued numbers). Never lowers it. */
export async function raiseDocNumberSequence(
  options: CreateAtomicDocNumberIncrementerOptions,
  key: AllocateNextInput,
  min: number,
): Promise<void> {
  assertMin(min);
  const { db, table } = options;
  const idFactory = options.idFactory ?? entityIdFactory;
  const now = new Date();
  await db
    .insert(table)
    .values({
      id: idFactory(),
      formatId: key.formatId,
      periodKey: key.periodKey,
      scope: normalizeScope(key.scope),
      currentValue: min,
      updatedAt: now,
    })
    .onConflictDoUpdate({
      target: [table.formatId, table.periodKey, table.scope],
      set: {
        currentValue: sql`CASE WHEN ${table.currentValue} < ${min} THEN ${min} ELSE ${table.currentValue} END`,
        updatedAt: now,
      },
    });
}
