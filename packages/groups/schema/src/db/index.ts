export type { DbDialect, PrismaProvider } from "./dialect.js";
export {
  SchemaDefinitionError,
  SchemaDefinitionErrorCode,
} from "../core/errors.js";
export type { FieldKind, FieldSpec, InferFieldType, TimestampMode } from "../core/types.js";
export {
  id,
  text,
  int,
  bigint,
  bool,
  timestamp,
  json,
} from "../core/fields.js";
export type { FieldBuilder } from "../core/types.js";
export { defineTable, defineTableSet, normalizeTableSet } from "./table-set.js";
export { normalizeTable } from "./normalize-table.js";
export type { TableDef, IndexDef, NormalizeTableOptions } from "./normalize-table.js";
export type { TableSetDef, PrefixParam, TableNameParam, NormalizeTableSetOptions } from "./table-set.js";
export type { TableIR, TableSetIR, ColumnIR, IndexIR } from "./ir.js";
export { TABLE_IR_VERSION } from "./ir.js";
export type { InferRow, InferInsert, InferTableSet } from "./infer.js";
export { describeTable } from "./describe.js";