import {
  createMysqlValuationsTables,
  createPgsqlValuationsTables,
  createSqliteValuationsTables,
} from "./tables.generated.js";
import type { DrizzleDialect } from "../../hash-chained-ledger/drizzle/tables.js";

export function createValuationLayerTables(
  dialect: DrizzleDialect,
  prefix = "val",
) {
  switch (dialect) {
    case "pgsql":
      return createPgsqlValuationsTables(prefix).costLayers;
    case "mysql":
      return createMysqlValuationsTables(prefix).costLayers;
    case "sqlite":
      return createSqliteValuationsTables(prefix).costLayers;
    default: {
      const _e: never = dialect;
      throw new Error(`Unsupported dialect: ${String(_e)}`);
    }
  }
}

export type ValuationLayerTable = ReturnType<typeof createValuationLayerTables>;