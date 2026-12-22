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
} from "./core/fields.js";
export type {
  FieldKind,
  FieldSpec,
  FieldDefaultValue,
  InferFieldType,
  TimestampMode,
  FieldBuilder,
  ReferenceOptions,
  ReferenceTarget,
  ReferentialAction,
} from "./core/types.js";
export { SchemaDefinitionError, SchemaDefinitionErrorCode } from "./core/errors.js";