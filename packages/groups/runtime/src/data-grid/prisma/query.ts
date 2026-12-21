import { isDecimalFieldType } from "../core/decimal-field-type.js";
import type {
  DataGridQuery,
  DataGridSchema,
  FilterNode,
  SortClause,
} from "../core/types.js";

export type PrismaDialect = "pgsql" | "mysql" | "sqlite";

/** Schema field name → Prisma model property name. */
export type PrismaColumnMap = Record<string, string>;

export type PrismaWhereInput = Record<string, unknown>;

function fieldTypeFor(schema: DataGridSchema, name: string) {
  return schema.fields.find((f) => f.name === name)?.type;
}

function decimalInFilters(node: FilterNode | undefined, schema: DataGridSchema): boolean {
  if (!node) return false;
  if (node.type === "clause") {
    return isDecimalFieldType(fieldTypeFor(schema, node.field) ?? "string");
  }
  return node.children.some((c) => decimalInFilters(c, schema));
}

export function queryUsesDecimalNumeric(
  query: DataGridQuery,
  schema: DataGridSchema,
): boolean {
  if (query.mode === "search") return false;
  if (decimalInFilters(query.filters, schema)) return true;
  return query.sorts.some((s) =>
    isDecimalFieldType(fieldTypeFor(schema, s.field) ?? "string"),
  );
}

function asList(value: unknown): unknown[] {
  if (Array.isArray(value)) return value;
  if (typeof value === "string") return value.split("|").filter(Boolean);
  return value == null ? [] : [value];
}

function asPair(value: unknown): [unknown, unknown] | null {
  if (Array.isArray(value) && value.length >= 2) return [value[0], value[1]];
  if (typeof value === "string" && value.includes("|")) {
    const [a, b] = value.split("|", 2);
    return [a, b];
  }
  return null;
}

function escapeLike(value: string): string {
  return value.replace(/[\\%_]/g, (ch) => `\\${ch}`);
}

function clauseToPrismaWhere(
  columns: PrismaColumnMap,
  schema: DataGridSchema,
  node: FilterNode,
): PrismaWhereInput | undefined {
  if (node.type === "group") {
    const parts = node.children
      .map((child) => clauseToPrismaWhere(columns, schema, child))
      .filter((part): part is PrismaWhereInput => part != null);
    if (parts.length === 0) return undefined;
    return node.logic === "or" ? { OR: parts } : { AND: parts };
  }

  const prop = columns[node.field];
  if (!prop) return undefined;
  const fieldType = fieldTypeFor(schema, node.field);
  if (fieldType && isDecimalFieldType(fieldType)) {
    return undefined;
  }

  const { op, value } = node;
  switch (op) {
    case "eq":
      return { [prop]: { equals: value } };
    case "neq":
      return { [prop]: { not: value } };
    case "gt":
      return { [prop]: { gt: value } };
    case "gte":
      return { [prop]: { gte: value } };
    case "lt":
      return { [prop]: { lt: value } };
    case "lte":
      return { [prop]: { lte: value } };
    case "contains":
      return { [prop]: { contains: String(value ?? ""), mode: "insensitive" } };
    case "notContains":
      return { NOT: { [prop]: { contains: String(value ?? ""), mode: "insensitive" } } };
    case "startsWith":
      return { [prop]: { startsWith: String(value ?? ""), mode: "insensitive" } };
    case "endsWith":
      return { [prop]: { endsWith: String(value ?? ""), mode: "insensitive" } };
    case "in":
      return { [prop]: { in: asList(value) } };
    case "notIn":
      return { [prop]: { notIn: asList(value) } };
    case "between": {
      const pair = asPair(value);
      if (!pair) return undefined;
      return { [prop]: { gte: pair[0], lte: pair[1] } };
    }
    case "notBetween": {
      const pair = asPair(value);
      if (!pair) return undefined;
      return {
        OR: [
          { [prop]: { lt: pair[0] } },
          { [prop]: { gt: pair[1] } },
        ],
      };
    }
    case "isNull":
      return { [prop]: null };
    case "isNotNull":
      return { NOT: { [prop]: null } };
    case "isEmpty":
      return { OR: [{ [prop]: null }, { [prop]: "" }] };
    case "isNotEmpty":
      return { AND: [{ NOT: { [prop]: null } }, { NOT: { [prop]: "" } }] };
    default:
      return undefined;
  }
}

export function buildPrismaWhere(
  columns: PrismaColumnMap,
  query: DataGridQuery,
  schema: DataGridSchema,
): PrismaWhereInput | undefined {
  if (query.mode === "search") {
    const q = (query.search ?? "").trim();
    if (!q) return undefined;
    const fields = schema.fields.filter((f) => f.searchable).map((f) => f.name);
    const parts = fields
      .map((name) => {
        const prop = columns[name];
        if (!prop) return undefined;
        return {
          [prop]: { contains: q, mode: "insensitive" },
        };
      })
      .filter((part) => part != null) as PrismaWhereInput[];
    return parts.length > 0 ? { OR: parts } : undefined;
  }

  if (!query.filters) return undefined;
  return clauseToPrismaWhere(columns, schema, query.filters);
}

export function buildPrismaOrderBy(
  columns: PrismaColumnMap,
  sorts: SortClause[],
  schema: DataGridSchema,
): Record<string, "asc" | "desc">[] {
  return sorts
    .map((sort) => {
      const prop = columns[sort.field];
      if (!prop) return undefined;
      const fieldType = fieldTypeFor(schema, sort.field);
      if (fieldType && isDecimalFieldType(fieldType)) return undefined;
      return { [prop]: sort.dir };
    })
    .filter((part): part is Record<string, "asc" | "desc"> => part != null);
}

export function paginationLimits(query: DataGridQuery): {
  take: number;
  skip?: number;
} {
  if (query.page.mode === "offset") {
    return {
      take: query.page.pageSize,
      skip: (query.page.page - 1) * query.page.pageSize,
    };
  }
  return { take: query.page.limit };
}

function qualifiedTableName(
  dialect: PrismaDialect,
  tableName: string,
  sqlSchema?: string,
): string {
  const table =
    dialect === "mysql" ? `\`${tableName}\`` : `"${tableName}"`;
  if (sqlSchema && dialect === "pgsql") {
    return `"${sqlSchema}".${table}`;
  }
  return table;
}

function sqlColumnRef(
  dialect: PrismaDialect,
  tableName: string,
  dbColumn: string,
  sqlSchema?: string,
): string {
  if (dialect === "mysql") {
    return `\`${tableName}\`.\`${dbColumn}\``;
  }
  return `${qualifiedTableName(dialect, tableName, sqlSchema)}."${dbColumn}"`;
}

function numericSqlOperand(
  dialect: PrismaDialect,
  tableName: string,
  dbColumn: string,
  sqlSchema?: string,
): string {
  const ref = sqlColumnRef(dialect, tableName, dbColumn, sqlSchema);
  if (dialect === "pgsql") return `(${ref})::numeric`;
  if (dialect === "mysql") return `cast(${ref} as decimal(65, 30))`;
  return `cast(${ref} as real)`;
}

function filterSqlColumn(
  dialect: PrismaDialect,
  tableName: string,
  dbColumn: string,
  fieldName: string,
  schema: DataGridSchema,
  sqlSchema?: string,
): string {
  const fieldType = fieldTypeFor(schema, fieldName);
  if (fieldType && isDecimalFieldType(fieldType)) {
    return numericSqlOperand(dialect, tableName, dbColumn, sqlSchema);
  }
  return sqlColumnRef(dialect, tableName, dbColumn, sqlSchema);
}

function clauseToSql(
  dialect: PrismaDialect,
  tableName: string,
  columns: PrismaColumnMap,
  dbColumnForField: (field: string) => string,
  schema: DataGridSchema,
  node: FilterNode,
  sqlSchema?: string,
): string | undefined {
  if (node.type === "group") {
    const parts = node.children
      .map((child) =>
        clauseToSql(
          dialect,
          tableName,
          columns,
          dbColumnForField,
          schema,
          child,
          sqlSchema,
        ),
      )
      .filter((part): part is string => part != null);
    if (parts.length === 0) return undefined;
    const join = node.logic === "or" ? " OR " : " AND ";
    return `(${parts.join(join)})`;
  }

  if (!columns[node.field]) return undefined;
  const col = filterSqlColumn(
    dialect,
    tableName,
    dbColumnForField(node.field),
    node.field,
    schema,
    sqlSchema,
  );
  const { op, value } = node;
  const lit = (v: unknown) =>
    v == null ? "NULL" : `'${String(v).replace(/'/g, "''")}'`;

  switch (op) {
    case "eq":
      return `${col} = ${lit(value)}`;
    case "neq":
      return `${col} <> ${lit(value)}`;
    case "gt":
      return `${col} > ${lit(value)}`;
    case "gte":
      return `${col} >= ${lit(value)}`;
    case "lt":
      return `${col} < ${lit(value)}`;
    case "lte":
      return `${col} <= ${lit(value)}`;
    case "contains":
      return `${sqlColumnRef(dialect, tableName, dbColumnForField(node.field), sqlSchema)} LIKE ${lit(`%${escapeLike(String(value ?? ""))}%`)}`;
    case "in": {
      const list = asList(value);
      if (list.length === 0) return undefined;
      return `${col} IN (${list.map(lit).join(", ")})`;
    }
    case "between": {
      const pair = asPair(value);
      if (!pair) return undefined;
      return `${col} BETWEEN ${lit(pair[0])} AND ${lit(pair[1])}`;
    }
    case "isNull":
      return `${sqlColumnRef(dialect, tableName, dbColumnForField(node.field), sqlSchema)} IS NULL`;
    case "isNotNull":
      return `${sqlColumnRef(dialect, tableName, dbColumnForField(node.field), sqlSchema)} IS NOT NULL`;
    default:
      return undefined;
  }
}

export function buildRawSqlWhere(
  dialect: PrismaDialect,
  tableName: string,
  columns: PrismaColumnMap,
  dbColumnForField: (field: string) => string,
  query: DataGridQuery,
  schema: DataGridSchema,
  sqlSchema?: string,
): string {
  if (query.mode === "search") {
    const q = (query.search ?? "").trim();
    if (!q) return "1=1";
    const fields = schema.fields.filter((f) => f.searchable).map((f) => f.name);
    const parts = fields
      .map((name) => {
        if (!columns[name]) return undefined;
        const ref = sqlColumnRef(dialect, tableName, dbColumnForField(name), sqlSchema);
        return `${ref} LIKE ${`'%${escapeLike(q).replace(/'/g, "''")}%'`}`;
      })
      .filter((part): part is string => part != null);
    return parts.length > 0 ? `(${parts.join(" OR ")})` : "1=1";
  }
  if (!query.filters) return "1=1";
  const clause = clauseToSql(
    dialect,
    tableName,
    columns,
    dbColumnForField,
    schema,
    query.filters,
    sqlSchema,
  );
  return clause ?? "1=1";
}

export function buildRawSqlOrderBy(
  dialect: PrismaDialect,
  tableName: string,
  columns: PrismaColumnMap,
  dbColumnForField: (field: string) => string,
  sorts: SortClause[],
  schema: DataGridSchema,
  sqlSchema?: string,
): string {
  const parts = sorts
    .map((sort) => {
      if (!columns[sort.field]) return undefined;
      const col = filterSqlColumn(
        dialect,
        tableName,
        dbColumnForField(sort.field),
        sort.field,
        schema,
        sqlSchema,
      );
      return `${col} ${sort.dir.toUpperCase()}`;
    })
    .filter((part): part is string => part != null);
  return parts.length > 0 ? parts.join(", ") : "1";
}