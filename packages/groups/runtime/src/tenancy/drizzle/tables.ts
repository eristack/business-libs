export type DrizzleDialect = "pgsql" | "sqlite";

import {
  createPgsqlTenancyTables,
  createSqliteTenancyTables,
} from "./tables.generated.js";

export function createTenancyTables(
  dialect: DrizzleDialect,
  prefix = "tenancy",
) {
  switch (dialect) {
    case "pgsql":
      return createPgsqlTenancyTables(prefix);
    case "sqlite":
      return createSqliteTenancyTables(prefix);
    default: {
      const _e: never = dialect;
      throw new Error(`Unsupported dialect: ${String(_e)}`);
    }
  }
}

export type TenancyTables = ReturnType<typeof createTenancyTables>;
