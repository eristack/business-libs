import { SchemaDefinitionErrorCode, schemaError } from "../core/errors.js";
import { isSnakeCase, propertyToSqlName } from "../core/snake-case.js";
import { toFieldSpec, type AnyFieldBuilder, type FieldDefaultValue } from "../core/types.js";
import { validateDefault } from "./validate-default.js";
import type { ColumnIR, IndexIR, TableIR } from "./ir.js";
import { TABLE_IR_VERSION } from "./ir.js";
import { assertTemplatePlaceholders, hasTemplate, resolveTemplate } from "./templates.js";

export interface IndexDef {
  readonly name: string;
  readonly columns: readonly string[];
  readonly unique?: boolean;
}

export interface TableDef<C extends Record<string, AnyFieldBuilder> = Record<string, AnyFieldBuilder>> {
  readonly name: string;
  readonly columns: C;
  readonly primaryKey?: readonly string[];
  readonly noPrimaryKey?: true;
  readonly prismaIdentifier?: readonly string[];
  readonly indexes?: readonly IndexDef[];
  readonly description?: string;
}

export interface NormalizeTableOptions {
  readonly prefix?: string;
  readonly table?: string;
}

function serializeDefault(
  value: FieldDefaultValue | Date,
  mode?: string,
): FieldDefaultValue {
  if (value instanceof Date) {
    if (mode === "date" || mode === "iso") {
      return value.toISOString();
    }
  }
  return value as FieldDefaultValue;
}

function columnIndexed(
  propertyName: string,
  columnPk: boolean,
  columnUnique: boolean,
  indexColumns: Set<string>,
): boolean {
  return columnPk || columnUnique || indexColumns.has(propertyName);
}

function assertMysqlIndexedText(col: ColumnIR, path: string): void {
  if (col.kind !== "text") return;
  if (col.maxLength === undefined) {
    schemaError(
      SchemaDefinitionErrorCode.MYSQL_INDEXED_TEXT_NEEDS_MAXLENGTH,
      `MySQL cannot index unbounded text on column ${col.propertyName}; set text({ maxLength })`,
      path,
    );
  }
}

export function normalizeTable(
  def: TableDef,
  options: NormalizeTableOptions = {},
): TableIR {
  const basePath = `table(${def.name})`;
  const entries = Object.entries(def.columns);
  if (entries.length === 0) {
    schemaError(SchemaDefinitionErrorCode.EMPTY_TABLE, "Table must have at least one column", basePath);
  }

  assertTemplatePlaceholders(def.name, `${basePath}.name`);

  const resolvedName = hasTemplate(def.name)
    ? resolveTemplate(def.name, {
        prefix: options.prefix,
        table: options.table,
      })
    : def.name;

  const sqlNames = new Map<string, string>();
  const columns: ColumnIR[] = [];
  const indexColumnProps = new Set<string>();
  for (const idx of def.indexes ?? []) {
    for (const c of idx.columns) {
      indexColumnProps.add(c);
    }
  }

  let columnLevelPk = false;
  for (const [propertyName, field] of entries) {
    const path = `${basePath}.columns.${propertyName}`;
    const state = field._state;
    validateDefault(state, `${path}.default`);
    if (state.maxLength !== undefined && state.kind !== "text") {
      schemaError(
        SchemaDefinitionErrorCode.MAX_LENGTH_ON_NON_TEXT,
        "maxLength is only valid on text columns",
        path,
      );
    }
    if (state.varchar === true && state.kind === "text" && state.maxLength === undefined) {
      schemaError(
        SchemaDefinitionErrorCode.VARCHAR_NEEDS_MAX_LENGTH,
        "text({ varchar: true }) requires maxLength",
        path,
      );
    }
    if (state.varchar === true && state.kind !== "text") {
      schemaError(
        SchemaDefinitionErrorCode.MAX_LENGTH_ON_NON_TEXT,
        "varchar is only valid on text columns",
        path,
      );
    }
    if (
      (state.precision !== undefined || state.scale !== undefined) &&
      state.kind !== "decimal"
    ) {
      schemaError(
        SchemaDefinitionErrorCode.PRECISION_SCALE_ON_NON_DECIMAL,
        "precision/scale are only valid on decimal columns",
        path,
      );
    }
    if (
      state.kind === "decimal" &&
      (state.precision === undefined) !== (state.scale === undefined)
    ) {
      schemaError(
        SchemaDefinitionErrorCode.DECIMAL_PRECISION_SCALE_PAIR,
        "decimal precision and scale must both be set or both omitted",
        path,
      );
    }
    const sqlName = state.sqlName ?? propertyToSqlName(propertyName);
    if (!isSnakeCase(sqlName)) {
      schemaError(
        SchemaDefinitionErrorCode.NON_SNAKE_CASE_SQL_NAME,
        `SQL column name must be snake_case: ${sqlName}`,
        path,
      );
    }
    if (sqlNames.has(sqlName)) {
      schemaError(
        SchemaDefinitionErrorCode.DUPLICATE_SQL_NAME,
        `Duplicate SQL column name: ${sqlName}`,
        path,
      );
    }
    sqlNames.set(sqlName, propertyName);
    if (state.primaryKey) columnLevelPk = true;
    const spec = toFieldSpec(state, sqlName);
    columns.push({
      propertyName,
      sqlName: spec.sqlName,
      kind: spec.kind,
      nullable: spec.nullable,
      unique: spec.unique,
      primaryKey: spec.primaryKey,
      ...(spec.maxLength !== undefined ? { maxLength: spec.maxLength } : {}),
      ...(spec.varchar === true ? { varchar: true as const } : {}),
      ...(spec.precision !== undefined ? { precision: spec.precision } : {}),
      ...(spec.scale !== undefined ? { scale: spec.scale } : {}),
      ...(spec.mode !== undefined ? { mode: spec.mode } : {}),
      ...(spec.default !== undefined
        ? { default: serializeDefault(spec.default, spec.mode) }
        : {}),
      ...(spec.description !== undefined ? { description: spec.description } : {}),
      ...(spec.tsType !== undefined ? { tsType: spec.tsType } : {}),
      ...(spec.mysqlFsp !== undefined ? { mysqlFsp: spec.mysqlFsp } : {}),
    });
  }

  const propertyNames = new Set(columns.map((c) => c.propertyName));
  const resolveColumn = (prop: string, ctx: string): string => {
    if (!propertyNames.has(prop)) {
      schemaError(
        SchemaDefinitionErrorCode.UNKNOWN_COLUMN,
        `Unknown column ${prop}`,
        ctx,
      );
    }
    return prop;
  };

  const tableLevelPkDeclared = def.primaryKey !== undefined;
  const tableLevelPk = tableLevelPkDeclared && def.primaryKey!.length > 0;

  if (def.prismaIdentifier !== undefined && def.noPrimaryKey !== true) {
    schemaError(
      SchemaDefinitionErrorCode.PRISMA_IDENTIFIER_REQUIRES_NO_PRIMARY_KEY,
      "prismaIdentifier is only allowed with noPrimaryKey: true",
      `${basePath}.prismaIdentifier`,
    );
  }

  if (def.noPrimaryKey === true) {
    if (columnLevelPk || tableLevelPkDeclared) {
      schemaError(
        SchemaDefinitionErrorCode.NO_PRIMARY_KEY_CONFLICT,
        "noPrimaryKey cannot be combined with column .primaryKey() or table primaryKey",
        basePath,
      );
    }
    if (def.prismaIdentifier === undefined || def.prismaIdentifier.length === 0) {
      schemaError(
        SchemaDefinitionErrorCode.NO_PRIMARY_KEY_NEEDS_PRISMA_IDENTIFIER,
        "noPrimaryKey tables must declare prismaIdentifier",
        `${basePath}.prismaIdentifier`,
      );
    }
  }

  if (columnLevelPk && tableLevelPk) {
    schemaError(
      SchemaDefinitionErrorCode.BOTH_PRIMARY_KEY_MODES,
      "Use either column .primaryKey() or table primaryKey, not both",
      basePath,
    );
  }

  let primaryKey: string[];
  let prismaIdentifier: string[] | null;

  if (def.noPrimaryKey === true) {
    primaryKey = [];
    const idPath = `${basePath}.prismaIdentifier`;
    const idSeen = new Set<string>();
    prismaIdentifier = def.prismaIdentifier!.map((p) => {
      const resolved = resolveColumn(p, idPath);
      if (idSeen.has(resolved)) {
        schemaError(
          SchemaDefinitionErrorCode.DUPLICATE_PROPERTY_NAME,
          `Duplicate prismaIdentifier column: ${resolved}`,
          idPath,
        );
      }
      idSeen.add(resolved);
      const col = columns.find((c) => c.propertyName === resolved)!;
      if (col.nullable) {
        schemaError(
          SchemaDefinitionErrorCode.NULLABLE_PRIMARY_KEY,
          `prismaIdentifier column cannot be nullable: ${resolved}`,
          idPath,
        );
      }
      return resolved;
    });
  } else {
    prismaIdentifier = null;
    if (tableLevelPk) {
      primaryKey = def.primaryKey!.map((p) => resolveColumn(p, `${basePath}.primaryKey`));
    } else {
      primaryKey = columns.filter((c) => c.primaryKey).map((c) => c.propertyName);
    }

    if (primaryKey.length === 0) {
      schemaError(
        SchemaDefinitionErrorCode.NO_PRIMARY_KEY,
        "Table must declare a primary key",
        basePath,
      );
    }

    const pkSeen = new Set<string>();
    for (const pkCol of primaryKey) {
      if (pkSeen.has(pkCol)) {
        schemaError(
          SchemaDefinitionErrorCode.DUPLICATE_PROPERTY_NAME,
          `Duplicate primary key column: ${pkCol}`,
          `${basePath}.primaryKey`,
        );
      }
      pkSeen.add(pkCol);
      const col = columns.find((c) => c.propertyName === pkCol)!;
      if (col.nullable) {
        schemaError(
          SchemaDefinitionErrorCode.NULLABLE_PRIMARY_KEY,
          `Primary key column cannot be nullable: ${pkCol}`,
          `${basePath}.primaryKey`,
        );
      }
    }
  }

  const pkSet = new Set(primaryKey);

  const indexes: IndexIR[] = [];
  const indexNames = new Set<string>();
  for (const idx of def.indexes ?? []) {
    assertTemplatePlaceholders(idx.name, `${basePath}.indexes.${idx.name}`);
    const resolvedIndexName = hasTemplate(idx.name)
      ? resolveTemplate(idx.name, {
          prefix: options.prefix,
          table: options.table ?? resolvedName,
        })
      : idx.name;
    if (indexNames.has(resolvedIndexName)) {
      schemaError(
        SchemaDefinitionErrorCode.DUPLICATE_INDEX_NAME,
        `Duplicate index name: ${resolvedIndexName}`,
        `${basePath}.indexes`,
      );
    }
    indexNames.add(resolvedIndexName);
    const cols = idx.columns.map((c) => resolveColumn(c, `${basePath}.indexes.${resolvedIndexName}`));
    indexes.push({
      name: resolvedIndexName,
      columns: cols,
      unique: idx.unique ?? false,
    });
  }

  const columnsWithPk = columns.map((c) => ({
    ...c,
    primaryKey: pkSet.has(c.propertyName),
  }));

  for (const col of columnsWithPk) {
    if (
      columnIndexed(
        col.propertyName,
        col.primaryKey,
        col.unique,
        indexColumnProps,
      )
    ) {
      assertMysqlIndexedText(col, `${basePath}.columns.${col.propertyName}`);
    }
  }

  return {
    schemaVersion: TABLE_IR_VERSION,
    name: resolvedName,
    ...(def.description !== undefined ? { description: def.description } : {}),
    columns: columnsWithPk,
    primaryKey,
    prismaIdentifier,
    indexes,
    ...(def.noPrimaryKey === true ? { noPrimaryKey: true as const } : {}),
  };
}