export const SchemaDefinitionErrorCode = {
  DUPLICATE_PROPERTY_NAME: "DUPLICATE_PROPERTY_NAME",
  DUPLICATE_SQL_NAME: "DUPLICATE_SQL_NAME",
  NON_SNAKE_CASE_SQL_NAME: "NON_SNAKE_CASE_SQL_NAME",
  EMPTY_TABLE: "EMPTY_TABLE",
  UNKNOWN_COLUMN: "UNKNOWN_COLUMN",
  BOTH_PRIMARY_KEY_MODES: "BOTH_PRIMARY_KEY_MODES",
  NULLABLE_PRIMARY_KEY: "NULLABLE_PRIMARY_KEY",
  NO_PRIMARY_KEY: "NO_PRIMARY_KEY",
  NO_PRIMARY_KEY_CONFLICT: "NO_PRIMARY_KEY_CONFLICT",
  NO_PRIMARY_KEY_NEEDS_PRISMA_IDENTIFIER: "NO_PRIMARY_KEY_NEEDS_PRISMA_IDENTIFIER",
  PRISMA_IDENTIFIER_REQUIRES_NO_PRIMARY_KEY: "PRISMA_IDENTIFIER_REQUIRES_NO_PRIMARY_KEY",
  MYSQL_INDEXED_TEXT_NEEDS_MAXLENGTH: "MYSQL_INDEXED_TEXT_NEEDS_MAXLENGTH",
  DEFAULT_VALUE_TYPE_MISMATCH: "DEFAULT_VALUE_TYPE_MISMATCH",
  MAX_LENGTH_ON_NON_TEXT: "MAX_LENGTH_ON_NON_TEXT",
  DUPLICATE_INDEX_NAME: "DUPLICATE_INDEX_NAME",
  INVALID_TEMPLATE_PLACEHOLDER: "INVALID_TEMPLATE_PLACEHOLDER",
  BOTH_TABLE_SET_NAMING_MODES: "BOTH_TABLE_SET_NAMING_MODES",
  MISSING_TABLE_SET_NAMING_MODE: "MISSING_TABLE_SET_NAMING_MODE",
} as const;

export type SchemaDefinitionErrorCode =
  (typeof SchemaDefinitionErrorCode)[keyof typeof SchemaDefinitionErrorCode];

export class SchemaDefinitionError extends Error {
  readonly code: SchemaDefinitionErrorCode;
  readonly path: string;

  constructor(code: SchemaDefinitionErrorCode, message: string, path: string) {
    super(message);
    this.name = "SchemaDefinitionError";
    this.code = code;
    this.path = path;
  }
}

export function schemaError(
  code: SchemaDefinitionErrorCode,
  message: string,
  path: string,
): never {
  throw new SchemaDefinitionError(code, message, path);
}