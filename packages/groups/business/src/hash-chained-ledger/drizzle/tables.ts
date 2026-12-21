export type DrizzleDialect = "pgsql" | "mysql" | "sqlite";

import {
  createMysqlHashChainedLedgerTables,
  createPgsqlHashChainedLedgerTables,
  createSqliteHashChainedLedgerTables,
} from "./tables.generated.js";

export function createHashChainedLedgerTables(
  dialect: DrizzleDialect,
  prefix = "hcl",
) {
  switch (dialect) {
    case "pgsql":
      return createPgsqlHashChainedLedgerTables(prefix);
    case "mysql":
      return createMysqlHashChainedLedgerTables(prefix);
    case "sqlite":
      return createSqliteHashChainedLedgerTables(prefix);
    default: {
      const _e: never = dialect;
      throw new Error(`Unsupported dialect: ${String(_e)}`);
    }
  }
}

export type HashChainedLedgerTables = ReturnType<typeof createHashChainedLedgerTables>;