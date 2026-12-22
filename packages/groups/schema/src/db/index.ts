export type { DbDialect, PrismaProvider } from "./dialect.js";
export {
  SchemaDefinitionError,
  SchemaDefinitionErrorCode,
} from "../core/errors.js";
export type {
  FieldKind,
  ColumnGroupKind,
  FieldSpec,
  InferFieldType,
  TimestampMode,
  ReferenceOptions,
  ReferenceTarget,
  ReferentialAction,
} from "../core/types.js";
export {
  id,
  text,
  decimal,
  int,
  bigint,
  bool,
  timestamp,
  json,
  instant,
  wall,
} from "../core/fields.js";
export type { FieldBuilder, ColumnGroupBuilder } from "../core/types.js";
export type {
  InstantFieldOptions,
  WallFieldOptions,
  TimestampColumnNaming,
} from "../core/timestamp-naming.js";
export { defineTable, defineTableSet, normalizeTableSet } from "./table-set.js";
export { normalizeTable } from "./normalize-table.js";
export type {
  TableDef,
  IndexDef,
  IndexColumnDef,
  ForeignKeyDef,
  NormalizeTableOptions,
} from "./normalize-table.js";
export { resolveRelations, defaultForeignKeyName } from "./relations.js";
export type { TableSetDef, PrefixParam, TableNameParam, NormalizeTableSetOptions } from "./table-set.js";
export type {
  TableIR,
  TableSetIR,
  ColumnIR,
  IndexIR,
  IndexEntryIR,
  ForeignKeyIR,
  ForeignKeyReferenceIR,
} from "./ir.js";
export { TABLE_IR_VERSION } from "./ir.js";
export type { InferRow, InferInsert, InferTableSet } from "./infer.js";
export { describeTable } from "./describe.js";
export {
  defineSchemaConfig,
  type SchemaConfig,
  type SchemaConfigInput,
  type SchemaDrizzleOutput,
  type SchemaOutputEntry,
  type SchemaPrismaOutput,
} from "./config.js";
export { loadSchemaConfig, resolveConfigPath } from "./config-load.js";
export { loadDefinitionIr } from "./definition-load.js";
export {
  runCheck,
  runGenerate,
  plannedFiles,
  type CheckMismatch,
  type CheckReport,
  type GenerateReport,
  type GeneratedFile,
} from "./generate-runner.js";
export { discoverSchemaConfigPaths } from "./workspace.js";