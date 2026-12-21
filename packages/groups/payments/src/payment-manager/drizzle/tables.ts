export type DrizzleDialect = "pgsql" | "mysql" | "sqlite";

import {
  createMysqlPaymentManagerTables,
  createPgsqlPaymentManagerTables,
  createSqlitePaymentManagerTables,
} from "./tables.generated.js";

/** Default prefix: `payment_manager` → `{prefix}_payment_intents`, `{prefix}_gateway_events`. */
export function createPaymentManagerTables(
  dialect: DrizzleDialect,
  prefix = "payment_manager",
) {
  switch (dialect) {
    case "pgsql":
      return createPgsqlPaymentManagerTables(prefix);
    case "mysql":
      return createMysqlPaymentManagerTables(prefix);
    case "sqlite":
      return createSqlitePaymentManagerTables(prefix);
    default: {
      const _e: never = dialect;
      throw new Error(`Unsupported dialect: ${String(_e)}`);
    }
  }
}

export type PaymentManagerTables = ReturnType<typeof createPaymentManagerTables>;