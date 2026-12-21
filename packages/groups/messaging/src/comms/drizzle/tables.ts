export type DrizzleDialect = "pgsql" | "mysql" | "sqlite";

import {
  createMysqlCommsTables,
  createPgsqlCommsTables,
  createSqliteCommsTables,
} from "./tables.generated.js";

export function createCommsTables(dialect: DrizzleDialect, prefix = "comms") {
  switch (dialect) {
    case "pgsql":
      return createPgsqlCommsTables(prefix);
    case "mysql":
      return createMysqlCommsTables(prefix);
    case "sqlite":
      return createSqliteCommsTables(prefix);
    default: {
      const _e: never = dialect;
      throw new Error(`Unsupported dialect: ${String(_e)}`);
    }
  }
}

export type CommsTables = ReturnType<typeof createCommsTables>;