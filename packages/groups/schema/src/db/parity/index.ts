export type { KnownDifference, ParityReport, ComparePostgresSchemasOptions } from "./compare-postgres.js";
export { comparePostgresSchemas } from "./compare-postgres.js";
export type { CompareSqliteInteropOptions, SqliteInteropReport } from "./compare-sqlite.js";
export { compareSqliteInterop } from "./compare-sqlite.js";
export {
  diffTableMetadata,
  fetchColumns,
  fetchForeignKeys,
  fetchIndexNames,
  fetchIndexes,
  fetchPrimaryKey,
  type ColumnMeta,
  type ForeignKeyMeta,
  type UniqueIndexMeta,
} from "./metadata.js";
export {
  composeAndValidateFragment,
  locatePrismaCli,
  prismaMigrateDiffScript,
  runPrisma,
} from "./prisma-cli.js";