export type DrizzleDialect = "pgsql" | "mysql" | "sqlite";

import {
  createMysqlIdempotencyTables,
  createPgsqlIdempotencyTables,
  createSqliteIdempotencyTables,
} from "./tables.generated.js";

export function createIdempotencyTables(dialect: DrizzleDialect, prefix = "idempotency") {
  switch (dialect) {
    case "pgsql":
      return createPgsqlIdempotencyTables(prefix);
    case "mysql":
      return createMysqlIdempotencyTables(prefix);
    case "sqlite":
      return createSqliteIdempotencyTables(prefix);
    default: {
      const _e: never = dialect;
      throw new Error(`Unsupported dialect: ${String(_e)}`);
    }
  }
}

export type IdempotencyTables = ReturnType<typeof createIdempotencyTables>;