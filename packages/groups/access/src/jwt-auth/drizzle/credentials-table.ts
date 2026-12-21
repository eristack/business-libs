import {
  createMysqlJwtAuthCredentialsTable,
  createPgsqlJwtAuthCredentialsTable,
  createSqliteJwtAuthCredentialsTable,
  type MysqlJwtAuthCredentialsTable,
  type PgsqlJwtAuthCredentialsTable,
  type SqliteJwtAuthCredentialsTable,
} from "./credentials.generated.js";
import type { DrizzleDialect } from "./types.js";

/**
 * Default credentials table name.
 * This is a **child of the app's users table** (via `subject`), not `users`.
 */
const DEFAULT_TABLE_NAME = "jwt_auth_credentials";

export function createCredentialsTable(
  dialect: "pgsql",
  tableName?: string,
): ReturnType<typeof createPgsqlCredentialsTable>;
export function createCredentialsTable(
  dialect: "mysql",
  tableName?: string,
): ReturnType<typeof createMysqlCredentialsTable>;
export function createCredentialsTable(
  dialect: "sqlite",
  tableName?: string,
): ReturnType<typeof createSqliteCredentialsTable>;
export function createCredentialsTable(
  dialect: DrizzleDialect,
  tableName = DEFAULT_TABLE_NAME,
) {
  switch (dialect) {
    case "pgsql":
      return createPgsqlCredentialsTable(tableName);
    case "mysql":
      return createMysqlCredentialsTable(tableName);
    case "sqlite":
      return createSqliteCredentialsTable(tableName);
    default: {
      const _exhaustive: never = dialect;
      throw new Error(`Unsupported dialect: ${String(_exhaustive)}`);
    }
  }
}

export function createPgsqlCredentialsTable(tableName = DEFAULT_TABLE_NAME) {
  return createPgsqlJwtAuthCredentialsTable(tableName);
}

export function createMysqlCredentialsTable(tableName = DEFAULT_TABLE_NAME) {
  return createMysqlJwtAuthCredentialsTable(tableName);
}

export function createSqliteCredentialsTable(tableName = DEFAULT_TABLE_NAME) {
  return createSqliteJwtAuthCredentialsTable(tableName);
}

export type PgsqlCredentialsTable = PgsqlJwtAuthCredentialsTable;
export type MysqlCredentialsTable = MysqlJwtAuthCredentialsTable;
export type SqliteCredentialsTable = SqliteJwtAuthCredentialsTable;
export type AnyCredentialsTable =
  | PgsqlCredentialsTable
  | MysqlCredentialsTable
  | SqliteCredentialsTable;