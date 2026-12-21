export type DrizzleDialect = "pgsql" | "mysql" | "sqlite";

import {
  createMysqlOutboxTables,
  createPgsqlOutboxTables,
  createSqliteOutboxTables,
} from "./tables.generated.js";

export function createOutboxTables(dialect: DrizzleDialect, prefix = "outbox") {
  switch (dialect) {
    case "pgsql":
      return createPgsqlOutboxTables(prefix);
    case "mysql":
      return createMysqlOutboxTables(prefix);
    case "sqlite":
      return createSqliteOutboxTables(prefix);
    default: {
      const _e: never = dialect;
      throw new Error(`Unsupported dialect: ${String(_e)}`);
    }
  }
}

export type OutboxTables = ReturnType<typeof createOutboxTables>;