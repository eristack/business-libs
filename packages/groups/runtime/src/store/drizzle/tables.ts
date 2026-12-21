import {
  createPgsqlBackseatTables,
  createSqliteBackseatTables,
} from "./tables.generated.js";

export type BackseatDrizzleDialect = "sqlite" | "pgsql";

/** Default table: `{prefix}_documents` — one row per Backseat document. */
export function createBackseatDocumentTables(
  dialect: BackseatDrizzleDialect,
  prefix = "backseat",
) {
  switch (dialect) {
    case "sqlite":
      return createSqliteBackseatTables(prefix);
    case "pgsql":
      return createPgsqlBackseatTables(prefix);
    default: {
      const _e: never = dialect;
      throw new Error(`Unsupported dialect: ${String(_e)}`);
    }
  }
}

export type BackseatDocumentTables = ReturnType<typeof createBackseatDocumentTables>;