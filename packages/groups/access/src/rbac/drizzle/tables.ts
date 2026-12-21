export type DrizzleDialect = "pgsql" | "mysql" | "sqlite";

import {
  createMysqlRbacTables,
  createPgsqlRbacTables,
  createSqliteRbacTables,
  type MysqlRbacTables,
  type PgsqlRbacTables,
  type SqliteRbacTables,
} from "./tables.generated.js";

/**
 * RBAC tables are children of your app users via `subject`.
 * Default names: rbac_permissions, rbac_roles, rbac_role_permissions,
 * rbac_subject_roles, rbac_subject_permissions.
 */
export function createRbacTables(dialect: DrizzleDialect, prefix = "rbac") {
  switch (dialect) {
    case "pgsql":
      return createPgsqlRbacTables(prefix);
    case "mysql":
      return createMysqlRbacTables(prefix);
    case "sqlite":
      return createSqliteRbacTables(prefix);
    default: {
      const _e: never = dialect;
      throw new Error(`Unsupported dialect: ${String(_e)}`);
    }
  }
}

export type RbacTables = ReturnType<typeof createRbacTables>;
export type { MysqlRbacTables, PgsqlRbacTables, SqliteRbacTables };