import type { DrizzleDialect } from "./types.js";
import {
  createMysqlJwtAuthRefreshTokensTable,
  createPgsqlJwtAuthRefreshTokensTable,
  createSqliteJwtAuthRefreshTokensTable,
  type MysqlJwtAuthRefreshTokensTable,
  type PgsqlJwtAuthRefreshTokensTable,
  type SqliteJwtAuthRefreshTokensTable,
} from "./refresh-tokens.generated.js";

const DEFAULT_TABLE_NAME = "jwt_auth_refresh_tokens";

export function createRefreshTokenTable(
  dialect: "pgsql",
  tableName?: string,
): ReturnType<typeof createPgsqlRefreshTokenTable>;
export function createRefreshTokenTable(
  dialect: "mysql",
  tableName?: string,
): ReturnType<typeof createMysqlRefreshTokenTable>;
export function createRefreshTokenTable(
  dialect: "sqlite",
  tableName?: string,
): ReturnType<typeof createSqliteRefreshTokenTable>;
export function createRefreshTokenTable(
  dialect: DrizzleDialect,
  tableName = DEFAULT_TABLE_NAME,
) {
  switch (dialect) {
    case "pgsql":
      return createPgsqlRefreshTokenTable(tableName);
    case "mysql":
      return createMysqlRefreshTokenTable(tableName);
    case "sqlite":
      return createSqliteRefreshTokenTable(tableName);
    default: {
      const _exhaustive: never = dialect;
      throw new Error(`Unsupported dialect: ${String(_exhaustive)}`);
    }
  }
}

export function createPgsqlRefreshTokenTable(tableName = DEFAULT_TABLE_NAME) {
  return createPgsqlJwtAuthRefreshTokensTable(tableName);
}

export function createMysqlRefreshTokenTable(tableName = DEFAULT_TABLE_NAME) {
  return createMysqlJwtAuthRefreshTokensTable(tableName);
}

export function createSqliteRefreshTokenTable(tableName = DEFAULT_TABLE_NAME) {
  return createSqliteJwtAuthRefreshTokensTable(tableName);
}

export type PgsqlRefreshTokenTable = PgsqlJwtAuthRefreshTokensTable;
export type MysqlRefreshTokenTable = MysqlJwtAuthRefreshTokensTable;
export type SqliteRefreshTokenTable = SqliteJwtAuthRefreshTokensTable;
export type AnyRefreshTokenTable =
  | PgsqlRefreshTokenTable
  | MysqlRefreshTokenTable
  | SqliteRefreshTokenTable;

export type { DrizzleDialect } from "./types.js";