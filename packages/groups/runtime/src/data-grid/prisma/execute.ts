import type { PrismaClientLike } from "@eristack/prisma";
import { buildDataGridResult } from "../core/page-info.js";
import type {
  DataGridQuery,
  DataGridResult,
  DataGridSchema,
} from "../core/types.js";
import {
  buildPrismaOrderBy,
  buildPrismaWhere,
  buildRawSqlOrderBy,
  buildRawSqlWhere,
  paginationLimits,
  queryUsesDecimalNumeric,
  type PrismaColumnMap,
  type PrismaDialect,
} from "./query.js";

export type PrismaListDelegate<TRow> = {
  findMany(args: {
    where?: Record<string, unknown>;
    orderBy?: Record<string, "asc" | "desc"> | Record<string, "asc" | "desc">[];
    take: number;
    skip?: number;
  }): Promise<TRow[]>;
  count(args?: { where?: Record<string, unknown> }): Promise<number>;
};

export type ExecutePrismaListOptions<TRow, TItem = TRow> = {
  dialect: PrismaDialect;
  delegate: PrismaListDelegate<TRow>;
  /**
   * When filter/sort touches `decimal` fields, the adapter runs `$queryRaw` with
   * `CAST` (sqlite `real`, pgsql `numeric`, mysql `decimal`) — Prisma `where` cannot
   * express numeric compare on string amount columns. Otherwise uses `findMany`/`count`.
   */
  tableName: string;
  dbColumnForField: (field: string) => string;
  columns: PrismaColumnMap;
  query: DataGridQuery;
  schema: DataGridSchema;
  /** Required for the raw decimal path — usually the app `prisma` client. */
  prisma?: PrismaClientLike;
  map?: (row: TRow) => TItem;
};

async function executeViaFindMany<TRow, TItem>(
  options: ExecutePrismaListOptions<TRow, TItem>,
): Promise<DataGridResult<TItem>> {
  const { delegate, query } = options;
  const where = buildPrismaWhere(options.columns, query, options.schema);
  const orderBy = buildPrismaOrderBy(
    options.columns,
    query.sorts,
    options.schema,
  );
  const { take, skip } = paginationLimits(query);

  let total = 0;
  if (query.page.mode === "offset") {
    total = await delegate.count(where ? { where } : undefined);
  }

  const rows = await delegate.findMany({
    ...(where ? { where } : {}),
    ...(orderBy.length > 0 ? { orderBy } : {}),
    take,
    ...(skip != null ? { skip } : {}),
  });

  const map = options.map ?? ((row: TRow) => row as unknown as TItem);
  return buildDataGridResult({
    items: rows.map(map),
    query,
    total,
  });
}

async function executeViaRaw<TRow, TItem>(
  options: ExecutePrismaListOptions<TRow, TItem>,
): Promise<DataGridResult<TItem>> {
  const { prisma, query, dialect, tableName } = options;
  type RawClient = PrismaClientLike & {
    $queryRawUnsafe?: (sql: string) => Promise<unknown>;
  };
  const rawClient = prisma as RawClient | undefined;
  if (!rawClient?.$queryRawUnsafe) {
    throw new Error("executePrismaList raw decimal path requires prisma.$queryRawUnsafe");
  }

  const sqlSchema =
    dialect === "pgsql"
      ? await resolvePgsqlTableSchema(rawClient, tableName)
      : undefined;

  const whereSql = buildRawSqlWhere(
    dialect,
    tableName,
    options.columns,
    options.dbColumnForField,
    query,
    options.schema,
    sqlSchema,
  );
  const orderSql = buildRawSqlOrderBy(
    dialect,
    tableName,
    options.columns,
    options.dbColumnForField,
    query.sorts,
    options.schema,
    sqlSchema,
  );
  const { take, skip } = paginationLimits(query);

  let total = 0;
  if (query.page.mode === "offset") {
    const countRows = (await rawClient.$queryRawUnsafe!(
      `SELECT count(*) as total FROM ${quoteTable(dialect, tableName, sqlSchema)} WHERE ${whereSql}`,
    )) as { total: number | bigint }[];
    total = Number(countRows[0]?.total ?? 0);
  }

  const offsetSql = skip != null ? ` OFFSET ${skip}` : "";
  const rows = (await rawClient.$queryRawUnsafe!(
    `SELECT * FROM ${quoteTable(dialect, tableName, sqlSchema)} WHERE ${whereSql} ORDER BY ${orderSql} LIMIT ${take}${offsetSql}`,
  )) as TRow[];

  const map = options.map ?? ((row: TRow) => row as unknown as TItem);
  return buildDataGridResult({
    items: rows.map(map),
    query,
    total,
  });
}

function quoteTable(
  dialect: PrismaDialect,
  tableName: string,
  sqlSchema?: string,
): string {
  if (dialect === "mysql") return `\`${tableName}\``;
  if (sqlSchema && dialect === "pgsql") {
    return `"${sqlSchema}"."${tableName}"`;
  }
  return `"${tableName}"`;
}

async function resolvePgsqlTableSchema(
  rawClient: PrismaClientLike & {
    $queryRawUnsafe?: (sql: string) => Promise<unknown>;
  },
  tableName: string,
): Promise<string | undefined> {
  const safeName = tableName.replace(/'/g, "''");
  const rows = (await rawClient.$queryRawUnsafe!(
    `SELECT n.nspname AS "schema" FROM pg_class c JOIN pg_namespace n ON n.oid = c.relnamespace WHERE c.relname = '${safeName}' AND c.relkind = 'r' AND n.nspname NOT IN ('pg_catalog', 'information_schema', 'pg_toast') AND n.nspname <> 'public' ORDER BY n.nspname LIMIT 1`,
  )) as { schema: string }[];
  return rows[0]?.schema;
}

/** Map schema field names to Prisma model properties present on `model`. */
export function columnsFromPrismaFields(
  model: Record<string, unknown>,
  schema: DataGridSchema,
): PrismaColumnMap {
  const columns: PrismaColumnMap = {};
  for (const field of schema.fields) {
    if (field.name in model) columns[field.name] = field.name;
  }
  return columns;
}

export async function executePrismaList<TRow, TItem = TRow>(
  options: ExecutePrismaListOptions<TRow, TItem>,
): Promise<DataGridResult<TItem>> {
  if (queryUsesDecimalNumeric(options.query, options.schema)) {
    return executeViaRaw(options);
  }
  return executeViaFindMany(options);
}