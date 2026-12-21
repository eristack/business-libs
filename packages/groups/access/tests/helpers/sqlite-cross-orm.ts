import Database from "better-sqlite3";
import { expect } from "vitest";

export function readSqliteRow(
  dbFile: string,
  table: string,
  columns: readonly string[],
  where?: { column: string; value: string },
): Record<string, unknown> | undefined {
  const db = new Database(dbFile, { readonly: true });
  try {
    const cols = columns.map((c) => `"${c}"`).join(", ");
    const sql = where
      ? `SELECT ${cols} FROM "${table}" WHERE "${where.column}" = ? LIMIT 1`
      : `SELECT ${cols} FROM "${table}" LIMIT 1`;
    const stmt = db.prepare(sql);
    return (
      where ? stmt.get(where.value) : stmt.get()
    ) as Record<string, unknown> | undefined;
  } finally {
    db.close();
  }
}

export function expectSqliteIsoText(
  row: Record<string, unknown> | undefined,
  columns: readonly string[],
): void {
  for (const col of columns) {
    expect(typeof row?.[col]).toBe("string");
    expect(row?.[col]).toBe(String(row?.[col]));
  }
}

export function expectSqliteUnixMs(
  row: Record<string, unknown> | undefined,
  columns: readonly string[],
): void {
  for (const col of columns) {
    const v = row?.[col];
    expect(v === null || v === undefined).toBe(false);
    if (typeof v === "number") {
      expect(Number.isInteger(v)).toBe(true);
      continue;
    }
    expect(typeof v).toBe("string");
    expect(Number.isInteger(Number(v))).toBe(true);
  }
}