export type DrizzleDialect = "pgsql" | "mysql" | "sqlite";

import {
  createMysqlEpochTables,
  createPgsqlEpochTables,
  createSqliteEpochTables,
} from "./tables.generated.js";

/** Default table: `{prefix}_counters` with scope PK and monotonic value. */
export function createEpochTables(dialect: DrizzleDialect, prefix = "epoch") {
  switch (dialect) {
    case "pgsql":
      return createPgsqlEpochTables(prefix);
    case "mysql":
      return createMysqlEpochTables(prefix);
    case "sqlite":
      return createSqliteEpochTables(prefix);
    default: {
      const _e: never = dialect;
      throw new Error(`Unsupported dialect: ${String(_e)}`);
    }
  }
}

export type EpochTables = ReturnType<typeof createEpochTables>;