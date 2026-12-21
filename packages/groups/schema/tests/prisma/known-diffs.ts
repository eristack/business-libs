/**
 * Documented Postgres DDL differences between Prisma migrate diff and Drizzle baseline.
 * Tables listed here are skipped in live parity comparison.
 */
export const KNOWN_DIFFS: ReadonlyArray<{ table: string; reason: string }> = [
  {
    table: "val_cost_layers",
    reason:
      "Baseline Drizzle DDL has no SQL PRIMARY KEY and uses numeric/varchar types; manifest IR models money-ish columns as text and Prisma emits @@id([keyId, id]) for noPrimaryKey. Postgres String skips @db.VarChar per generator rules.",
  },
];