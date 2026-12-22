import { and, eq, inArray } from "drizzle-orm";

/** Default insert batch size for child-row writers. */
export const WRITE_CHUNK = 100;

/**
 * Minimal Drizzle handle used by the writers. Apps pass the `db` from
 * `openDrizzle` (sqlite or Postgres).
 */
export type ChildDeltaSql = {
  insert: (table: never) => {
    values: (rows: never) => PromiseLike<unknown> & {
      onConflictDoNothing: () => PromiseLike<unknown>;
    };
  };
  update: (table: never) => {
    set: (values: never) => {
      where: (condition: never) => PromiseLike<unknown>;
    };
  };
  delete: (table: never) => {
    where: (condition: never) => PromiseLike<unknown>;
  };
};

type IdTable = { id: unknown };
type ParentKeyTable = Record<string, unknown>;

function asSql(sql: ChildDeltaSql | object): ChildDeltaSql {
  return sql as ChildDeltaSql;
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
  if (value === null || typeof value !== "object") return false;
  const proto = Object.getPrototypeOf(value);
  return proto === Object.prototype || proto === null;
}

/** JSON-like value with object keys sorted so insertion order cannot affect equality. */
function canonicalize(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(canonicalize);
  if (!isPlainObject(value)) return value;
  const sorted: Record<string, unknown> = {};
  for (const key of Object.keys(value).sort()) {
    sorted[key] = canonicalize(value[key]);
  }
  return sorted;
}

/**
 * Row equality that ignores object key order.
 * Nested objects are compared the same way; arrays stay ordered.
 */
export function sameRow(a: unknown, b: unknown): boolean {
  return JSON.stringify(canonicalize(a)) === JSON.stringify(canonicalize(b));
}

export async function insertRows<T extends Record<string, unknown>>(
  sql: ChildDeltaSql | object,
  table: unknown,
  rows: readonly T[],
  chunkSize = WRITE_CHUNK,
) {
  const db = asSql(sql);
  if (rows.length === 0) return;
  for (let offset = 0; offset < rows.length; offset += chunkSize) {
    const chunk = rows.slice(offset, offset + chunkSize);
    await db.insert(table as never).values(chunk as never);
  }
}

export async function insertRowsIgnore<T extends Record<string, unknown>>(
  sql: ChildDeltaSql | object,
  table: unknown,
  rows: readonly T[],
  chunkSize = WRITE_CHUNK,
) {
  const db = asSql(sql);
  if (rows.length === 0) return;
  for (let offset = 0; offset < rows.length; offset += chunkSize) {
    const chunk = rows.slice(offset, offset + chunkSize);
    await db
      .insert(table as never)
      .values(chunk as never)
      .onConflictDoNothing();
  }
}

export function diffByKey<T>(
  previous: readonly T[],
  next: readonly T[],
  keyOf: (row: T) => string,
) {
  const previousByKey = new Map(previous.map((row) => [keyOf(row), row]));
  const nextKeys = new Set(next.map(keyOf));
  const removed = previous.filter((row) => !nextKeys.has(keyOf(row))).map(keyOf);
  const inserted: T[] = [];
  const updated: T[] = [];
  for (const row of next) {
    const before = previousByKey.get(keyOf(row));
    if (!before) inserted.push(row);
    else if (!sameRow(before, row)) updated.push(row);
  }
  return { removed, inserted, updated };
}

function parentKeyString(key: string | number): string {
  return String(key);
}

/** Diff child rows keyed by `id`: delete removed, update changed, insert new. */
export async function writeIdDelta<T extends { id: string }>(
  sql: ChildDeltaSql | object,
  table: IdTable,
  previous: readonly T[],
  next: readonly T[],
) {
  const db = asSql(sql);
  const { removed, inserted, updated } = diffByKey(previous, next, (row) => row.id);
  if (removed.length > 0) {
    await db
      .delete(table as never)
      .where(inArray((table as { id: never }).id, removed) as never);
  }
  for (const row of updated) {
    const { id, ...set } = row;
    await db
      .update(table as never)
      .set(set as never)
      .where(eq((table as { id: never }).id, id) as never);
  }
  await insertRows(db, table, inserted);
}

/**
 * Diff child rows keyed by a parent FK plus a secondary key (`sequence`, `kind`,
 * `currency`, …). Keys are compared as strings so `1` and `"1"` match.
 */
export async function writeParentKeyDelta<T extends Record<string, unknown>>(
  sql: ChildDeltaSql | object,
  table: ParentKeyTable,
  parentColumn: unknown,
  parentField: string,
  parentId: string,
  keyColumn: unknown,
  previous: readonly T[],
  next: readonly T[],
  keyOf: (row: T) => string | number,
) {
  const db = asSql(sql);
  const stringKeyOf = (row: T) => parentKeyString(keyOf(row));
  const { removed, inserted, updated } = diffByKey(previous, next, stringKeyOf);
  if (removed.length > 0) {
    await db
      .delete(table as never)
      .where(
        and(
          eq(parentColumn as never, parentId),
          inArray(keyColumn as never, removed as never),
        ) as never,
      );
  }
  for (const row of updated) {
    const key = parentKeyString(keyOf(row));
    const set = { ...row };
    delete set[parentField];
    await db
      .update(table as never)
      .set(set as never)
      .where(
        and(
          eq(parentColumn as never, parentId),
          eq(keyColumn as never, key as never),
        ) as never,
      );
  }
  await insertRows(db, table, inserted);
}

/** Singleton child row keyed only by the parent id. */
export async function writeSingletonDelta<T extends Record<string, unknown>>(
  sql: ChildDeltaSql | object,
  table: unknown,
  parentColumn: unknown,
  parentField: string,
  parentId: string,
  previous: readonly T[],
  next: readonly T[],
) {
  const db = asSql(sql);
  const before = previous[0];
  const after = next[0];
  if (!before && !after) return;
  if (before && !after) {
    await db
      .delete(table as never)
      .where(eq(parentColumn as never, parentId) as never);
    return;
  }
  if (!before && after) {
    await insertRows(db, table, [after]);
    return;
  }
  if (before && after && !sameRow(before, after)) {
    const set = { ...after };
    delete set[parentField];
    await db
      .update(table as never)
      .set(set as never)
      .where(eq(parentColumn as never, parentId) as never);
  }
}
