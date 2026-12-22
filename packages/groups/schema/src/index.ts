export const SCHEMA_PACKAGE = "@eristack/schema" as const;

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
} from "./core/fields.js";
export type {
  FieldKind,
  ColumnGroupKind,
  FieldSpec,
  FieldDefaultValue,
  InferFieldType,
  TimestampMode,
  FieldBuilder,
  ColumnGroupBuilder,
  ReferenceOptions,
  ReferenceTarget,
  ReferentialAction,
} from "./core/types.js";
export type {
  InstantFieldOptions,
  WallFieldOptions,
  TimestampColumnNaming,
} from "./core/timestamp-naming.js";
export { SchemaDefinitionError, SchemaDefinitionErrorCode } from "./core/errors.js";