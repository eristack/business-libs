export type DrizzleDialect = "pgsql" | "mysql" | "sqlite";

import {
  createMysqlOauthTables,
  createPgsqlOauthTables,
  createSqliteOauthTables,
  type MysqlOauthTables,
  type PgsqlOauthTables,
  type SqliteOauthTables,
} from "./tables.generated.js";

export function createOAuthTables(dialect: DrizzleDialect, prefix = "oauth") {
  switch (dialect) {
    case "pgsql":
      return createPgsqlOauthTables(prefix);
    case "mysql":
      return createMysqlOauthTables(prefix);
    case "sqlite":
      return createSqliteOauthTables(prefix);
    default: {
      const _e: never = dialect;
      throw new Error(`Unsupported dialect: ${String(_e)}`);
    }
  }
}

export type OAuthTables = ReturnType<typeof createOAuthTables>;
export type { MysqlOauthTables, PgsqlOauthTables, SqliteOauthTables };