import { SchemaDefinitionErrorCode, schemaError } from "../core/errors.js";
import { isSnakeCase, propertyToSqlName } from "../core/snake-case.js";
import {
  REFERENTIAL_ACTIONS,
  isColumnGroupBuilder,
  toFieldSpec,
  type AnyColumnBuilder,
  type AnyColumnGroupBuilder,
  type FieldDefaultValue,
  type ReferenceOptions,
  type ReferenceTarget,
} from "../core/types.js";
import {
  resolveInstantColumnNames,
  resolveWallColumnNames,
} from "../core/timestamp-naming.js";
import { validateDefault } from "./validate-default.js";
import type { ColumnIR, ForeignKeyIR, IndexEntryIR, IndexIR, TableIR } from "./ir.js";
import { parseReferenceTarget } from "./relations.js";
import { TABLE_IR_VERSION } from "./ir.js";
import { assertTemplatePlaceholders, hasTemplate, resolveTemplate } from "./templates.js";

/** Plain property name, a property with sort order, or a raw SQL expression using `{property}` placeholders. */
export type IndexColumnDef =
  | string
  | { readonly column: string; readonly order?: "asc" | "desc" }
  | { readonly expression: string };

export interface IndexDef {
  readonly name: string;
  readonly columns: readonly IndexColumnDef[];
  readonly unique?: boolean;
  /** Partial index predicate with `{property}` placeholders (not supported on MySQL). */
  readonly where?: string;
}

export interface ForeignKeyDef extends ReferenceOptions {
  readonly columns: readonly string[];
  readonly references: {
    readonly table: string;
    readonly columns: readonly string[];
    readonly area?: string;
  };
}

export interface TableDef<C extends Record<string, AnyColumnBuilder> = Record<string, AnyColumnBuilder>> {
  readonly name: string;
  readonly columns: C;
  readonly primaryKey?: readonly string[];
  readonly noPrimaryKey?: true;
  readonly prismaIdentifier?: readonly string[];
  readonly indexes?: readonly IndexDef[];
  /** Composite or explicitly named foreign keys; single columns can use `.references()`. */
  readonly foreignKeys?: readonly ForeignKeyDef[];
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

function assertPropertyPlaceholders(sql: string, props: ReadonlySet<string>, path: string): void {
  for (const m of sql.matchAll(/\{([^}]+)\}/g)) {
    if (!props.has(m[1]!)) {
      schemaError(
        SchemaDefinitionErrorCode.UNKNOWN_COLUMN,
        `Unknown column ${m[1]} in SQL placeholder`,
        path,
      );
    }
  }
}

const TIMEZONE_MAX_LENGTH = 64;
const WALL_LOCAL_MAX_LENGTH = 64;

function expandColumnGroup(field: AnyColumnGroupBuilder): ColumnIR[] {
  const { kind, logicalName, nullable, options, description } = field._state;
  const origin = { kind, logicalName };
  const desc = description !== undefined ? { description } : {};
  if (kind === "instant") {
    const names = resolveInstantColumnNames(logicalName, options);
    return [
      {
        propertyName: names.instantProperty,
        sqlName: names.instantSql,
        kind: "timestamp",
        nullable,
        unique: false,
        primaryKey: false,
        mode: "iso",
        mysqlFsp: 3,
        origin,
        ...desc,
      },
      {
        propertyName: names.timezoneProperty,
        sqlName: names.timezoneSql,
        kind: "text",
        nullable,
        unique: false,
        primaryKey: false,
        maxLength: TIMEZONE_MAX_LENGTH,
        varchar: true,
        origin,
        ...desc,
      },
    ];
  }
  const names = resolveWallColumnNames(logicalName, options);
  return [
    {
      propertyName: names.localProperty,
      sqlName: names.localSql,
      kind: "text",
      nullable,
      unique: false,
      primaryKey: false,
      maxLength: WALL_LOCAL_MAX_LENGTH,
      origin,
      ...desc,
    },
    {
      propertyName: names.timezoneProperty,
      sqlName: names.timezoneSql,
      kind: "text",
      nullable,
      unique: false,
      primaryKey: false,
      maxLength: TIMEZONE_MAX_LENGTH,
      varchar: true,
      origin,
      ...desc,
    },
  ];
}

function rememberColumnName(
  sqlNames: Map<string, string>,
  propertyNames: Map<string, string>,
  groupSqlNames: Set<string>,
  groupPropertyNames: Set<string>,
  col: ColumnIR,
  path: string,
  fromGroup: boolean,
): void {
  if (!isSnakeCase(col.sqlName)) {
    schemaError(
      SchemaDefinitionErrorCode.NON_SNAKE_CASE_SQL_NAME,
      `SQL column name must be snake_case: ${col.sqlName}`,
      path,
    );
  }
  const sqlTaken = sqlNames.has(col.sqlName);
  const propTaken = propertyNames.has(col.propertyName);
  if (sqlTaken || propTaken) {
    const involvedGroup =
      fromGroup ||
      groupSqlNames.has(col.sqlName) ||
      groupPropertyNames.has(col.propertyName);
    if (involvedGroup) {
      const clash = sqlTaken ? col.sqlName : col.propertyName;
      schemaError(
        SchemaDefinitionErrorCode.COLUMN_GROUP_DUPLICATE_COLUMN,
        `Column group expands to a name already used in this table: ${clash}`,
        path,
      );
    }
    schemaError(
      SchemaDefinitionErrorCode.DUPLICATE_SQL_NAME,
      `Duplicate SQL column name: ${col.sqlName}`,
      path,
    );
  }
  sqlNames.set(col.sqlName, col.propertyName);
  propertyNames.set(col.propertyName, col.sqlName);
  if (fromGroup) {
    groupSqlNames.add(col.sqlName);
    groupPropertyNames.add(col.propertyName);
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
  const propertyNameMap = new Map<string, string>();
  const groupSqlNames = new Set<string>();
  const groupPropertyNames = new Set<string>();
  const columns: ColumnIR[] = [];
  const indexColumnProps = new Set<string>();
  for (const idx of def.indexes ?? []) {
    for (const c of idx.columns) {
      if (typeof c === "string") indexColumnProps.add(c);
      else if ("column" in c) indexColumnProps.add(c.column);
    }
  }

  let columnLevelPk = false;
  for (const [propertyName, field] of entries) {
    const path = `${basePath}.columns.${propertyName}`;
    if (isColumnGroupBuilder(field)) {
      for (const col of expandColumnGroup(field)) {
        rememberColumnName(
          sqlNames,
          propertyNameMap,
          groupSqlNames,
          groupPropertyNames,
          col,
          path,
          true,
        );
        columns.push(col);
      }
      continue;
    }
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
    if (state.primaryKey) columnLevelPk = true;
    const spec = toFieldSpec(state, sqlName);
    const col: ColumnIR = {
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
    };
    rememberColumnName(
      sqlNames,
      propertyNameMap,
      groupSqlNames,
      groupPropertyNames,
      col,
      path,
      false,
    );
    columns.push(col);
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
    const ctx = `${basePath}.indexes.${resolvedIndexName}`;
    const cols: string[] = [];
    const entries: IndexEntryIR[] = [];
    let plain = true;
    for (const c of idx.columns) {
      if (typeof c === "string") {
        cols.push(resolveColumn(c, ctx));
        entries.push({ column: c });
      } else if ("column" in c) {
        cols.push(resolveColumn(c.column, ctx));
        if (c.order === "desc") {
          plain = false;
          entries.push({ column: c.column, order: "desc" });
        } else {
          entries.push({ column: c.column });
        }
      } else if (typeof c.expression === "string" && c.expression.trim() !== "") {
        plain = false;
        assertPropertyPlaceholders(c.expression, propertyNames, ctx);
        entries.push({ expression: c.expression });
      } else {
        schemaError(SchemaDefinitionErrorCode.INVALID_INDEX_ENTRY, "Index entry needs a column or expression", ctx);
      }
    }
    if (entries.length === 0) {
      schemaError(SchemaDefinitionErrorCode.INVALID_INDEX_ENTRY, "Index needs at least one entry", ctx);
    }
    if (idx.where !== undefined) assertPropertyPlaceholders(idx.where, propertyNames, ctx);
    indexes.push({
      name: resolvedIndexName,
      columns: cols,
      unique: idx.unique ?? false,
      ...(plain ? {} : { entries }),
      ...(idx.where !== undefined ? { where: idx.where } : {}),
    });
  }

  const foreignKeys: ForeignKeyIR[] = [];
  const fkCtx = `${basePath}.foreignKeys`;
  const addForeignKey = (
    columnsIn: readonly string[],
    refTable: string,
    refColumns: readonly string[],
    refArea: string | undefined,
    opts: ReferenceOptions,
    ctx: string,
  ): void => {
    const cols = columnsIn.map((c) => resolveColumn(c, ctx));
    if (cols.length === 0 || cols.length !== refColumns.length) {
      schemaError(
        SchemaDefinitionErrorCode.REFERENCE_COLUMN_COUNT_MISMATCH,
        "Foreign key needs the same, non-zero number of local and referenced columns",
        ctx,
      );
    }
    for (const action of [opts.onDelete, opts.onUpdate]) {
      if (action !== undefined && !(REFERENTIAL_ACTIONS as readonly string[]).includes(action)) {
        schemaError(
          SchemaDefinitionErrorCode.INVALID_REFERENTIAL_ACTION,
          `Unknown referential action: ${String(action)}`,
          ctx,
        );
      }
    }
    if (opts.onDelete === "set null" || opts.onUpdate === "set null") {
      for (const c of cols) {
        if (!columns.find((x) => x.propertyName === c)!.nullable) {
          schemaError(
            SchemaDefinitionErrorCode.SET_NULL_ON_NON_NULLABLE,
            `"set null" needs a nullable column; ${c} is not nullable`,
            ctx,
          );
        }
      }
    }
    foreignKeys.push({
      name: opts.name ?? "",
      ...(opts.name !== undefined ? { explicitName: true as const } : {}),
      columns: cols,
      references: {
        ...(refArea !== undefined ? { area: refArea } : {}),
        table: refTable,
        columns: [...refColumns],
      },
      ...(opts.onDelete !== undefined && opts.onDelete !== "no action" ? { onDelete: opts.onDelete } : {}),
      ...(opts.onUpdate !== undefined && opts.onUpdate !== "no action" ? { onUpdate: opts.onUpdate } : {}),
      ...(opts.field !== undefined ? { field: opts.field } : {}),
      ...(opts.back !== undefined ? { back: opts.back } : {}),
    });
  };
  for (const [propertyName, field] of entries) {
    if (isColumnGroupBuilder(field)) continue;
    const ref = field._state.references;
    if (ref === undefined) continue;
    const target = parseReferenceTarget(ref.target as ReferenceTarget, `${basePath}.columns.${propertyName}`);
    addForeignKey([propertyName], target.table, [target.column], target.area, ref, `${basePath}.columns.${propertyName}`);
  }
  for (const fk of def.foreignKeys ?? []) {
    addForeignKey(fk.columns, fk.references.table, fk.references.columns, fk.references.area, fk, fkCtx);
  }
  const fkNames = new Set<string>();
  for (const fk of foreignKeys) {
    if (fk.name === "") continue;
    if (fkNames.has(fk.name) || indexNames.has(fk.name)) {
      schemaError(
        SchemaDefinitionErrorCode.DUPLICATE_CONSTRAINT_NAME,
        `Duplicate constraint name: ${fk.name}`,
        fkCtx,
      );
    }
    fkNames.add(fk.name);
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
    ...(foreignKeys.length > 0 ? { foreignKeys } : {}),
    ...(def.noPrimaryKey === true ? { noPrimaryKey: true as const } : {}),
  };
}