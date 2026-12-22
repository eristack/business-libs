import { createHash } from "node:crypto";
import { existsSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import type BetterSqlite3 from "better-sqlite3";
import type { ColumnIR, TableIR, TableSetIR } from "../ir.js";
import { drizzleDdl } from "../drizzle/drizzle-ddl.js";
import { generatePrismaFragment, resolveModelName } from "../prisma/generate.js";
import { buildPrismaRelationContext } from "../prisma/relations.js";
import type { IdColumnImport } from "../drizzle/types.js";
import { loadSqliteTablesFromIr } from "./drizzle-tables.js";
import { prismaMigrateDiffScript, runPrisma } from "./prisma-cli.js";

export interface CompareSqliteInteropOptions {
  readonly tables: TableSetIR | readonly TableIR[];
  readonly idColumn?: IdColumnImport;
  readonly modelNames?: Readonly<Record<string, string>>;
  readonly prismaCli?: string;
  readonly packageRoot?: string;
  /** Other table sets of the same config (resolved); needed for cross-set foreign keys. */
  readonly siblings?: readonly { readonly set: TableSetIR; readonly modelNames?: Readonly<Record<string, string>> }[];
}

export interface SqliteInteropReport {
  readonly ok: boolean;
  readonly differences: readonly string[];
  readonly checkedTables: readonly string[];
}


const SAMPLE_ID = "018bcfe5-687b-7bcd-af01-234567890123";
const SAMPLE_ID_B = "018bcfe5-687b-7bcf-af01-234567890124";
const SAMPLE_ISO = "2024-06-01T12:34:56.789Z";
const SAMPLE_ISO_B = "2024-07-02T08:00:00.000Z";
const SAMPLE_DATE = new Date(SAMPLE_ISO);
const SAMPLE_DATE_B = new Date(SAMPLE_ISO_B);

// Loaded on demand: `./db/parity` also serves Postgres-only users, who do not install these.
let Database: typeof BetterSqlite3;
let drizzle: (typeof import("drizzle-orm/better-sqlite3"))["drizzle"];

async function loadSqliteDrivers(): Promise<void> {
  Database = (await import("better-sqlite3")).default;
  drizzle = (await import("drizzle-orm/better-sqlite3")).drizzle;
}

function tablesFromInput(input: TableSetIR | readonly TableIR[]): TableIR[] {
  if (Array.isArray(input)) return [...input];
  return Object.values((input as TableSetIR).tables);
}

function delegateKey(modelName: string): string {
  return modelName.charAt(0).toLowerCase() + modelName.slice(1);
}

function pkFields(table: TableIR): string[] {
  if (table.primaryKey.length > 0) return [...table.primaryKey];
  if (table.prismaIdentifier?.length) return [...table.prismaIdentifier];
  return [];
}

function sampleValue(col: ColumnIR, tag: "a" | "b"): unknown {
  const id = tag === "a" ? SAMPLE_ID : SAMPLE_ID_B;
  switch (col.kind) {
    case "id":
      return id;
    case "text":
    case "decimal":
      return tag === "a" ? `sample-${col.propertyName}` : `sample-b-${col.propertyName}`;
    case "int":
      return tag === "a" ? 42 : 43;
    case "bigint":
      return tag === "a" ? 9_007_199_254_740_991 : 9_007_199_254_740_990;
    case "bool":
      return tag === "a";
    case "json":
      return tag === "a" ? { sample: true, n: 1 } : { sample: true, n: 2 };
    case "timestamp":
      if (col.mode === "iso") {
        return tag === "a" ? SAMPLE_ISO : SAMPLE_ISO_B;
      }
      return tag === "a" ? SAMPLE_DATE : SAMPLE_DATE_B;
    default:
      return null;
  }
}

function buildSampleRow(table: TableIR, tag: "a" | "b"): Record<string, unknown> {
  const row: Record<string, unknown> = {};
  for (const col of table.columns) {
    if (col.default !== undefined && col.kind !== "id" && !col.primaryKey && !pkFields(table).includes(col.propertyName)) {
      continue;
    }
    if (!col.nullable && col.default === undefined) {
      row[col.propertyName] = sampleValue(col, tag);
    } else if (col.primaryKey || pkFields(table).includes(col.propertyName)) {
      row[col.propertyName] = sampleValue(col, tag);
    }
  }
  for (const col of table.columns) {
    if (row[col.propertyName] !== undefined) continue;
    if (col.default !== undefined) continue;
    if (!col.nullable) {
      row[col.propertyName] = sampleValue(col, tag);
    }
  }
  return row;
}

function prismaDataFromRow(table: TableIR, row: Record<string, unknown>): Record<string, unknown> {
  const data: Record<string, unknown> = {};
  for (const col of table.columns) {
    const v = row[col.propertyName];
    if (v === undefined) continue;
    if (col.kind === "timestamp" && col.mode !== "iso" && v instanceof Date) {
      data[col.propertyName] = v;
    } else     if (col.kind === "bigint" && (typeof v === "number" || typeof v === "bigint")) {
      data[col.propertyName] = typeof v === "bigint" ? v : BigInt(v);
    } else {
      data[col.propertyName] = v;
    }
  }
  return data;
}

function sqlColumnList(table: TableIR): string[] {
  return table.columns.map((c) => c.sqlName);
}

function readRawRow(db: BetterSqlite3.Database, table: TableIR): Record<string, unknown> | undefined {
  const cols = sqlColumnList(table).map((c) => `"${c}"`).join(", ");
  const stmt = db.prepare(`SELECT ${cols} FROM "${table.name}" LIMIT 1`);
  return stmt.get() as Record<string, unknown> | undefined;
}

function normalizePhysical(col: ColumnIR, value: unknown): string {
  if (value === null || value === undefined) return "null";
  switch (col.kind) {
    case "bool":
      return value === 1 || value === true ? "true" : "false";
    case "bigint":
      return String(value);
    case "json":
      return JSON.stringify(typeof value === "string" ? JSON.parse(value) : value);
    case "timestamp":
      if (col.mode === "iso") {
        return new Date(String(value)).toISOString();
      }
      if (value instanceof Date) {
        return String(value.getTime());
      }
      if (typeof value === "number") {
        return String(value);
      }
      if (typeof value === "string") {
        return String(new Date(value).getTime());
      }
      return String(value);
    case "id":
    case "text":
    case "decimal":
      return String(value);
    case "int":
      return String(Number(value));
    default:
      return JSON.stringify(value);
  }
}

function compareRawRows(
  table: TableIR,
  a: Record<string, unknown> | undefined,
  b: Record<string, unknown> | undefined,
  label: string,
): string[] {
  if (!a || !b) {
    return [`${table.name} ${label}: missing row`];
  }
  const diffs: string[] = [];
  for (const col of table.columns) {
    const av = a[col.sqlName];
    const bv = b[col.sqlName];
    const na = normalizePhysical(col, av);
    const nb = normalizePhysical(col, bv);
    if (na !== nb) {
      diffs.push(
        `${table.name}.${col.sqlName} ${label}: ${JSON.stringify(na)} vs ${JSON.stringify(nb)}`,
      );
    }
  }
  return diffs;
}

const clientCache = new Map<string, { clientPath: string; dir: string }>();

let tsxLoaderRegistered = false;

async function ensureTsxLoader(): Promise<void> {
  if (tsxLoaderRegistered) return;
  const { register } = await import("tsx/esm/api");
  register();
  tsxLoaderRegistered = true;
}

function hashFragment(fragment: string): string {
  return createHash("sha256").update(fragment).digest("hex").slice(0, 16);
}

type PrismaClientCtor = new (options: { adapter: unknown }) => {
  [key: string]: unknown;
  $disconnect(): Promise<void>;
};

function prismaClientRoot(packageRoot: string): string {
  const here = path.dirname(fileURLToPath(import.meta.url));
  for (const root of [packageRoot, here]) {
    let dir = root;
    for (;;) {
      if (existsSync(path.join(dir, "node_modules", "@prisma", "client"))) return dir;
      const parent = path.dirname(dir);
      if (parent === dir) break;
      dir = parent;
    }
  }
  throw new Error("`@prisma/client` not found — install it to run `eristack-schema parity --sqlite`");
}

async function loadPrismaClient(
  fragment: string,
  packageRoot: string,
  prismaCli?: string,
): Promise<{ prisma: PrismaClientCtor; cacheDir: string }> {
  const key = hashFragment(fragment);
  const cached = clientCache.get(key);
  await ensureTsxLoader();
  if (cached) {
    const mod = await import(`${pathToFileURL(cached.clientPath).href}?t=${Date.now()}`);
    return { prisma: mod.PrismaClient as PrismaClientCtor, cacheDir: cached.dir };
  }

  // Inside the consumer's project, so the generated client resolves their `@prisma/client`.
  const cacheRoot = path.join(prismaClientRoot(packageRoot), "node_modules", ".cache", "eristack-schema");
  mkdirSync(cacheRoot, { recursive: true });
  const dir = mkdtempSync(path.join(cacheRoot, "sqlite-"));
  const schemaDir = path.join(dir, "prisma", "schema");
  mkdirSync(schemaDir, { recursive: true });
  writeFileSync(
    path.join(schemaDir, "base.prisma"),
    `generator client {
  provider = "prisma-client"
  output   = "../generated"
}

datasource db {
  provider = "sqlite"
}
`,
    "utf8",
  );
  writeFileSync(path.join(schemaDir, "fragment.prisma"), fragment, "utf8");
  writeFileSync(
    path.join(dir, "prisma.config.ts"),
    `import { defineConfig } from "prisma/config";
export default defineConfig({
  schema: "prisma/schema",
  datasource: { url: "file:./placeholder.sqlite" },
});
`,
    "utf8",
  );
  runPrisma(["generate", "--config", "prisma.config.ts"], dir, prismaCli, packageRoot);
  const clientPath = path.join(dir, "prisma", "generated", "client.ts");
  clientCache.set(key, { clientPath, dir });
  const mod = await import(`${pathToFileURL(clientPath).href}?t=${Date.now()}`);
  return {
    prisma: mod.PrismaClient as PrismaClientCtor,
    cacheDir: dir,
  };
}

interface ForeignKeyRow {
  table: string;
  from: string;
  to: string;
  on_update: string;
  on_delete: string;
}

/** Foreign keys as SQLite reports them, in a stable order (SQLite has no constraint names). */
function readForeignKeys(db: BetterSqlite3.Database, table: string): string[] {
  const rows = db.prepare(`PRAGMA foreign_key_list("${table}")`).all() as ForeignKeyRow[];
  return rows
    .map((r) => `${r.from} -> ${r.table}.${r.to} on update ${r.on_update.toLowerCase()} on delete ${r.on_delete.toLowerCase()}`)
    .sort();
}

function applyDdl(dbFile: string, ddl: string): BetterSqlite3.Database {
  const db = new Database(dbFile);
  // Sample rows reference parents that do not exist; interop is about column encoding, not integrity.
  db.pragma("foreign_keys = OFF");
  db.exec(ddl);
  return db;
}

async function interopTable(
  table: TableIR,
  tableKey: string,
  drizzleTable: unknown,
  fragment: string,
  options: CompareSqliteInteropOptions,
): Promise<string[]> {
  const packageRoot = path.resolve(options.packageRoot ?? process.cwd());
  const area = Array.isArray(options.tables) ? "" : (options.tables as TableSetIR).area;
  const modelName = resolveModelName({ provider: "sqlite", modelNames: options.modelNames }, area, tableKey, table);
  const delegate = delegateKey(modelName);
  const diffs: string[] = [];
  const workDir = mkdtempSync(path.join(tmpdir(), "eristack-sqlite-parity-"));
  const dbFile = path.join(workDir, "interop.sqlite");

  try {
  // Drizzle-authored DDL
    const drizzleOnlyTables = { [tableKey]: drizzleTable };
    const drizzleDdlText = await drizzleDdl(drizzleOnlyTables as Record<string, unknown>, "sqlite");
    const sqliteDrizzle = applyDdl(dbFile, drizzleDdlText);
    const drizzleForeignKeys = readForeignKeys(sqliteDrizzle, table.name);

    const rowA = buildSampleRow(table, "a");
    const db = drizzle(sqliteDrizzle);
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    await (db as any).insert(drizzleTable).values(rowA).run();

    const rawAfterDrizzle = readRawRow(sqliteDrizzle, table);

    const { prisma: PrismaClientCtor } = await loadPrismaClient(fragment, packageRoot, options.prismaCli);
    const { PrismaBetterSqlite3 } = await import("@prisma/adapter-better-sqlite3");
    const prisma = new PrismaClientCtor({
      adapter: new PrismaBetterSqlite3({ url: `file:${dbFile}` }, { timestampFormat: "unixepoch-ms" }),
    });
    // Sample rows reference parents that do not exist; the interop check is about column encoding only.
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    await (prisma as any).$executeRawUnsafe("PRAGMA foreign_keys = OFF");

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const model = prisma[delegate] as any;
    if (!model) {
      diffs.push(`${table.name}: missing prisma delegate ${delegate}`);
      await prisma.$disconnect();
      return diffs;
    }

    await model.findFirst();
    const rawAfterPrismaRead = readRawRow(sqliteDrizzle, table);
    diffs.push(
      ...compareRawRows(
        table,
        rawAfterDrizzle,
        rawAfterPrismaRead,
        "drizzle-write then prisma-read raw (drizzle DDL)",
      ),
    );

    await model.deleteMany();
    await model.create({ data: prismaDataFromRow(table, buildSampleRow(table, "b")) });

    const rawAfterPrismaWrite = readRawRow(sqliteDrizzle, table);
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    await (db as any).select().from(drizzleTable).limit(1);
    const rawAfterDrizzleRead = readRawRow(sqliteDrizzle, table);
    diffs.push(
      ...compareRawRows(
        table,
        rawAfterPrismaWrite,
        rawAfterDrizzleRead,
        "prisma-write then drizzle-read raw (drizzle DDL)",
      ),
    );
    await prisma.$disconnect();
    sqliteDrizzle.close();

    // Prisma-authored DDL
    const prismaDbFile = path.join(workDir, "interop-prisma.sqlite");
    const prismaDdl = prismaMigrateDiffScript(
      fragment,
      "sqlite",
      `file:${prismaDbFile}`,
      options.prismaCli,
      packageRoot,
    );
    const sqlitePrisma = applyDdl(prismaDbFile, prismaDdl);
    const prisma2 = new PrismaClientCtor({
      adapter: new PrismaBetterSqlite3({ url: `file:${prismaDbFile}` }, { timestampFormat: "unixepoch-ms" }),
    });
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    await (prisma2 as any).$executeRawUnsafe("PRAGMA foreign_keys = OFF");
    const prismaForeignKeys = readForeignKeys(sqlitePrisma, table.name);
    if (JSON.stringify(drizzleForeignKeys) !== JSON.stringify(prismaForeignKeys)) {
      diffs.push(
        `${table.name}: foreign keys differ drizzle=${JSON.stringify(drizzleForeignKeys)} prisma=${JSON.stringify(prismaForeignKeys)}`,
      );
    }
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const model2 = prisma2[delegate] as any;
    await model2.create({ data: prismaDataFromRow(table, rowA) });
    const rawPrismaDdl = readRawRow(sqlitePrisma, table);

    const db2 = drizzle(sqlitePrisma);
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    await (db2 as any).select().from(drizzleTable).limit(1);
    const rawAfterDrizzleOnPrismaDdl = readRawRow(sqlitePrisma, table);
    diffs.push(
      ...compareRawRows(
        table,
        rawPrismaDdl,
        rawAfterDrizzleOnPrismaDdl,
        "prisma-write then drizzle-read raw (prisma DDL)",
      ),
    );
    await prisma2.$disconnect();
    sqlitePrisma.close();
  } finally {
    rmSync(workDir, { recursive: true, force: true });
  }

  return diffs;
}

export async function compareSqliteInterop(
  options: CompareSqliteInteropOptions,
): Promise<SqliteInteropReport> {
  await ensureTsxLoader();
  const packageRoot = path.resolve(options.packageRoot ?? process.cwd());
  const siblings = options.siblings ?? [];
  const ownSet = Array.isArray(options.tables) ? undefined : (options.tables as TableSetIR);
  const relations = ownSet
    ? buildPrismaRelationContext([
        { set: ownSet, modelNames: options.modelNames },
        ...siblings.map((s) => ({ set: s.set, modelNames: s.modelNames })),
      ])
    : undefined;
  const fragment = [
    generatePrismaFragment(options.tables, {
      provider: "sqlite",
      modelNames: options.modelNames,
      ...(relations ? { relations } : {}),
    }),
    ...siblings.map((s) =>
      generatePrismaFragment(s.set, {
        provider: "sqlite",
        modelNames: s.modelNames,
        ...(relations ? { relations } : {}),
      }),
    ),
  ].join("\n");

  await loadSqliteDrivers();
  const drizzleTables = await loadSqliteTablesFromIr(options.tables, {
    idColumn: options.idColumn,
    packageRoot,
    siblings: siblings.map((s) => s.set),
  });

  const allDiffs: string[] = [];
  const checked: string[] = [];

  const tableList = tablesFromInput(options.tables);
  const set = Array.isArray(options.tables) ? null : (options.tables as TableSetIR);

  for (const table of tableList) {
    const tableKey =
      set !== null
        ? (Object.entries(set.tables).find(([, t]) => t.name === table.name)?.[0] ?? table.name)
        : table.name;
    const drizzleTable = drizzleTables[tableKey];
    if (!drizzleTable) {
      allDiffs.push(`${table.name}: drizzle table missing for key ${tableKey}`);
      continue;
    }
    checked.push(table.name);
    const diffs = await interopTable(table, tableKey, drizzleTable, fragment, {
      ...options,
      packageRoot,
    });
    allDiffs.push(...diffs);
  }

  return {
    ok: allDiffs.length === 0,
    differences: allDiffs,
    checkedTables: checked,
  };
}