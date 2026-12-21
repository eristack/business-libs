import Database from "better-sqlite3";
import { expect } from "vitest";

export function readRawRow(
  dbFile: string,
  table: string,
  columns: readonly string[],
  where?: { column: string; value: unknown },
): Record<string, unknown> | undefined {
  const db = new Database(dbFile, { readonly: true });
  try {
    const colList = columns.map((c) => `"${c}"`).join(", ");
    if (where) {
      return db
        .prepare(
          `SELECT ${colList} FROM "${table}" WHERE "${where.column}" = ? LIMIT 1`,
        )
        .get(where.value) as Record<string, unknown> | undefined;
    }
    return db
      .prepare(`SELECT ${colList} FROM "${table}" LIMIT 1`)
      .get() as Record<string, unknown> | undefined;
  } finally {
    db.close();
  }
}

/** SQLite iso-mode timestamps must match Drizzle text bytes exactly. */
export function expectRawIsoColumn(value: unknown, expectedIso: string): void {
  expect(typeof value).toBe("string");
  expect(value).toBe(expectedIso);
}

export function expectRawNullableText(
  value: unknown,
  expected: string | null,
): void {
  if (expected === null) {
    expect(value).toBeNull();
    return;
  }
  expect(typeof value).toBe("string");
  expect(value).toBe(expected);
}