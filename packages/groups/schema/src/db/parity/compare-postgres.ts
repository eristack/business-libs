import type pg from "pg";
import type { TableIR, TableSetIR } from "../ir.js";
import { drizzleDdl } from "../drizzle/drizzle-ddl.js";
import { generatePrismaFragment } from "../prisma/generate.js";
import type { IdColumnImport } from "../drizzle/types.js";
import { loadPgsqlTablesFromIr } from "./drizzle-tables.js";
import {
  diffTableMetadata,
  fetchColumns,
  fetchIndexes,
  fetchPrimaryKey,
} from "./metadata.js";
import { prismaMigrateDiffScript } from "./prisma-cli.js";

export interface KnownDifference {
  readonly table: string;
  readonly reason: string;
}

export interface ParityReport {
  readonly ok: boolean;
  readonly differences: readonly string[];
  readonly notes: readonly string[];
  readonly checkedTables: readonly string[];
}

export interface ComparePostgresSchemasOptions {
  readonly url: string;
  readonly tables: TableSetIR | readonly TableIR[];
  readonly idColumn?: IdColumnImport;
  readonly modelNames?: Readonly<Record<string, string>>;
  readonly prismaCli?: string;
  readonly knownDifferences?: readonly KnownDifference[];
  /** Package root for resolving drizzle-orm when loading generated parity modules (CLI --cwd). */
  readonly packageRoot?: string;
}

function randomSchema(): string {
  return `parity_${Math.random().toString(36).slice(2, 10)}`;
}

function tablesFromInput(input: TableSetIR | readonly TableIR[]): TableIR[] {
  if (Array.isArray(input)) return [...input];
  return Object.values((input as TableSetIR).tables);
}

function tableNamesFromInput(input: TableSetIR | readonly TableIR[]): string[] {
  return tablesFromInput(input).map((t) => t.name);
}

function noPrimaryKeyTables(input: TableSetIR | readonly TableIR[]): Set<string> {
  return new Set(
    tablesFromInput(input).filter((t) => t.noPrimaryKey === true).map((t) => t.name),
  );
}

async function applySql(client: pg.Client, schema: string, sql: string): Promise<void> {
  await client.query(`CREATE SCHEMA "${schema}"`);
  await client.query(`SET search_path TO "${schema}"`);
  await client.query(sql);
}

async function dropSchema(client: pg.Client, schema: string): Promise<void> {
  await client.query(`DROP SCHEMA IF EXISTS "${schema}" CASCADE`);
}

function isPkMismatch(line: string): boolean {
  return line.includes(": PK mismatch ");
}

export async function comparePostgresSchemas(
  options: ComparePostgresSchemasOptions,
): Promise<ParityReport> {
  const pg = await import("pg");
  const known = new Set((options.knownDifferences ?? []).map((d) => d.table));
  const noPk = noPrimaryKeyTables(options.tables);
  const client = new pg.default.Client({ connectionString: options.url });
  await client.connect();

  const allDiffs: string[] = [];
  const notes: string[] = [];
  const checked: string[] = [];
  const prismaSchema = randomSchema();
  const drizzleSchema = randomSchema();

  try {
    const fragment = generatePrismaFragment(options.tables, {
      provider: "postgresql",
      modelNames: options.modelNames,
    });
    const urlPrisma = new URL(options.url);
    urlPrisma.searchParams.set("schema", prismaSchema);
    const prismaDdl = prismaMigrateDiffScript(
      fragment,
      "postgresql",
      urlPrisma.toString(),
      options.prismaCli,
      options.packageRoot,
    );
    await applySql(client, prismaSchema, prismaDdl);

    const pgTables = await loadPgsqlTablesFromIr(options.tables, {
      idColumn: options.idColumn,
      packageRoot: options.packageRoot,
    });
    const drizzleDdlSql = await drizzleDdl(pgTables, "pgsql");
    await applySql(client, drizzleSchema, drizzleDdlSql);

    const names = tableNamesFromInput(options.tables);
    for (const table of names) {
      if (known.has(table)) continue;
      checked.push(table);
      const prismaMeta = {
        columns: await fetchColumns(client, prismaSchema, table),
        pk: await fetchPrimaryKey(client, prismaSchema, table),
        indexes: await fetchIndexes(client, prismaSchema, table),
      };
      const drizzleMeta = {
        columns: await fetchColumns(client, drizzleSchema, table),
        pk: await fetchPrimaryKey(client, drizzleSchema, table),
        indexes: await fetchIndexes(client, drizzleSchema, table),
      };
      const tableDiffs = diffTableMetadata(table, prismaMeta, drizzleMeta);
      const pkDiffs = tableDiffs.filter(isPkMismatch);
      const rest = tableDiffs.filter((d) => !isPkMismatch(d));
      if (noPk.has(table) && pkDiffs.length > 0) {
        notes.push(
          `${table}: expected PK mismatch (noPrimaryKey; Prisma @@id only) ${pkDiffs[0]!.replace(`${table}: `, "")}`,
        );
      } else {
        allDiffs.push(...pkDiffs);
      }
      allDiffs.push(...rest);
    }
  } finally {
    try {
      await dropSchema(client, prismaSchema);
      await dropSchema(client, drizzleSchema);
    } catch {
      /* best-effort cleanup */
    }
    await client.end();
  }

  return {
    ok: allDiffs.length === 0,
    differences: allDiffs,
    notes,
    checkedTables: checked,
  };
}