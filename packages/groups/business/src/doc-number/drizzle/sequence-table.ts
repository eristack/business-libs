import type { DrizzleDialect } from "./types.js";
import {
  createMysqlDocNumberSequencesTable,
  createPgsqlDocNumberSequencesTable,
  createSqliteDocNumberSequencesTable,
  type MysqlDocNumberSequencesTable,
  type PgsqlDocNumberSequencesTable,
  type SqliteDocNumberSequencesTable,
} from "./tables.generated.js";

const DEFAULT_TABLE_NAME = "doc_number_sequences";

export function createDocNumberSequenceTable(
  dialect: "pgsql",
  tableName?: string,
): ReturnType<typeof createPgsqlDocNumberSequenceTable>;
export function createDocNumberSequenceTable(
  dialect: "mysql",
  tableName?: string,
): ReturnType<typeof createMysqlDocNumberSequenceTable>;
export function createDocNumberSequenceTable(
  dialect: "sqlite",
  tableName?: string,
): ReturnType<typeof createSqliteDocNumberSequenceTable>;
export function createDocNumberSequenceTable(
  dialect: DrizzleDialect,
  tableName = DEFAULT_TABLE_NAME,
) {
  switch (dialect) {
    case "pgsql":
      return createPgsqlDocNumberSequenceTable(tableName);
    case "mysql":
      return createMysqlDocNumberSequenceTable(tableName);
    case "sqlite":
      return createSqliteDocNumberSequenceTable(tableName);
    default: {
      const _exhaustive: never = dialect;
      throw new Error(`Unsupported dialect: ${String(_exhaustive)}`);
    }
  }
}

export function createPgsqlDocNumberSequenceTable(tableName = DEFAULT_TABLE_NAME) {
  return createPgsqlDocNumberSequencesTable(tableName);
}

export function createMysqlDocNumberSequenceTable(tableName = DEFAULT_TABLE_NAME) {
  return createMysqlDocNumberSequencesTable(tableName);
}

export function createSqliteDocNumberSequenceTable(tableName = DEFAULT_TABLE_NAME) {
  return createSqliteDocNumberSequencesTable(tableName);
}

export type PgsqlDocNumberSequenceTable = PgsqlDocNumberSequencesTable;
export type MysqlDocNumberSequenceTable = MysqlDocNumberSequencesTable;
export type SqliteDocNumberSequenceTable = SqliteDocNumberSequencesTable;
export type AnyDocNumberSequenceTable =
  | PgsqlDocNumberSequenceTable
  | MysqlDocNumberSequenceTable
  | SqliteDocNumberSequenceTable;