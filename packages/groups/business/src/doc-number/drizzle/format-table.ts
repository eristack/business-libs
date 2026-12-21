import type { DrizzleDialect } from "./types.js";
import {
  createMysqlDocNumberFormatsTable,
  createPgsqlDocNumberFormatsTable,
  createSqliteDocNumberFormatsTable,
  type MysqlDocNumberFormatsTable,
  type PgsqlDocNumberFormatsTable,
  type SqliteDocNumberFormatsTable,
} from "./tables.generated.js";

const DEFAULT_TABLE_NAME = "doc_number_formats";

export function createDocNumberFormatTable(
  dialect: "pgsql",
  tableName?: string,
): ReturnType<typeof createPgsqlDocNumberFormatTable>;
export function createDocNumberFormatTable(
  dialect: "mysql",
  tableName?: string,
): ReturnType<typeof createMysqlDocNumberFormatTable>;
export function createDocNumberFormatTable(
  dialect: "sqlite",
  tableName?: string,
): ReturnType<typeof createSqliteDocNumberFormatTable>;
export function createDocNumberFormatTable(
  dialect: DrizzleDialect,
  tableName = DEFAULT_TABLE_NAME,
) {
  switch (dialect) {
    case "pgsql":
      return createPgsqlDocNumberFormatTable(tableName);
    case "mysql":
      return createMysqlDocNumberFormatTable(tableName);
    case "sqlite":
      return createSqliteDocNumberFormatTable(tableName);
    default: {
      const _exhaustive: never = dialect;
      throw new Error(`Unsupported dialect: ${String(_exhaustive)}`);
    }
  }
}

export function createPgsqlDocNumberFormatTable(tableName = DEFAULT_TABLE_NAME) {
  return createPgsqlDocNumberFormatsTable(tableName);
}

export function createMysqlDocNumberFormatTable(tableName = DEFAULT_TABLE_NAME) {
  return createMysqlDocNumberFormatsTable(tableName);
}

export function createSqliteDocNumberFormatTable(tableName = DEFAULT_TABLE_NAME) {
  return createSqliteDocNumberFormatsTable(tableName);
}

export type PgsqlDocNumberFormatTable = PgsqlDocNumberFormatsTable;
export type MysqlDocNumberFormatTable = MysqlDocNumberFormatsTable;
export type SqliteDocNumberFormatTable = SqliteDocNumberFormatsTable;
export type AnyDocNumberFormatTable =
  | PgsqlDocNumberFormatTable
  | MysqlDocNumberFormatTable
  | SqliteDocNumberFormatTable;