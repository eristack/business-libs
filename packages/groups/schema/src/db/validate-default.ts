import { SchemaDefinitionErrorCode, schemaError } from "../core/errors.js";
import type { FieldDefaultValue, MutableFieldState } from "../core/types.js";

function isJsonValue(value: unknown): value is FieldDefaultValue {
  if (value === null) return true;
  const t = typeof value;
  if (t === "string" || t === "number" || t === "boolean") return true;
  if (Array.isArray(value)) return value.every(isJsonValue);
  if (t === "object") {
    return Object.values(value as Record<string, unknown>).every(isJsonValue);
  }
  return false;
}

export function validateDefault(state: MutableFieldState, path: string): void {
  if (state.default === undefined) return;
  const value = state.default;
  if (!isJsonValue(value)) {
    schemaError(
      SchemaDefinitionErrorCode.DEFAULT_VALUE_TYPE_MISMATCH,
      "Default must be JSON-serialisable",
      path,
    );
  }
  const kind = state.kind;
  switch (kind) {
    case "id":
    case "text":
    case "decimal":
      if (typeof value !== "string") {
        schemaError(
          SchemaDefinitionErrorCode.DEFAULT_VALUE_TYPE_MISMATCH,
          `Expected string default for ${kind}`,
          path,
        );
      }
      break;
    case "int":
      if (typeof value !== "number" || !Number.isInteger(value)) {
        schemaError(
          SchemaDefinitionErrorCode.DEFAULT_VALUE_TYPE_MISMATCH,
          "Expected integer default for int",
          path,
        );
      }
      break;
    case "bigint":
      if (typeof value !== "number" || !Number.isInteger(value)) {
        schemaError(
          SchemaDefinitionErrorCode.DEFAULT_VALUE_TYPE_MISMATCH,
          "Expected integer default for bigint (stored as bigint at runtime)",
          path,
        );
      }
      break;
    case "bool":
      if (typeof value !== "boolean") {
        schemaError(
          SchemaDefinitionErrorCode.DEFAULT_VALUE_TYPE_MISMATCH,
          "Expected boolean default for bool",
          path,
        );
      }
      break;
    case "timestamp":
      if (state.mode === "date") {
        if (!(value instanceof Date) && typeof value !== "string") {
          schemaError(
            SchemaDefinitionErrorCode.DEFAULT_VALUE_TYPE_MISMATCH,
            "Expected Date or ISO string default for timestamp date mode",
            path,
          );
        }
      } else if (state.mode === "iso") {
        if (typeof value !== "string") {
          schemaError(
            SchemaDefinitionErrorCode.DEFAULT_VALUE_TYPE_MISMATCH,
            "Expected string default for timestamp iso mode",
            path,
          );
        }
      } else if (state.mode === "epoch-ms") {
        if (typeof value !== "number" || !Number.isInteger(value)) {
          schemaError(
            SchemaDefinitionErrorCode.DEFAULT_VALUE_TYPE_MISMATCH,
            "Expected integer default for timestamp epoch-ms mode",
            path,
          );
        }
      }
      break;
    case "json":
      break;
    default:
      break;
  }
}