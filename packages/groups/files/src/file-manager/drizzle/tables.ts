export type DrizzleDialect = "pgsql" | "mysql" | "sqlite";

import {
  createMysqlFileManagerTables,
  createPgsqlFileManagerTables,
  createSqliteFileManagerTables,
} from "./tables.generated.js";

/** Default: `{prefix}_files` — canonical metadata rows; blob bytes live in object storage. */
export function createFileManagerTables(
  dialect: DrizzleDialect,
  prefix = "file_manager",
) {
  switch (dialect) {
    case "pgsql":
      return createPgsqlFileManagerTables(prefix);
    case "mysql":
      return createMysqlFileManagerTables(prefix);
    case "sqlite":
      return createSqliteFileManagerTables(prefix);
    default: {
      const _e: never = dialect;
      throw new Error(`Unsupported dialect: ${String(_e)}`);
    }
  }
}

export type FileManagerTables = ReturnType<typeof createFileManagerTables>;