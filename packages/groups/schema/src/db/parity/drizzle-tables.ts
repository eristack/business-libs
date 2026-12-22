import { mkdirSync, rmSync, writeFileSync } from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
import type { TableIR, TableSetIR } from "../ir.js";
import { areaToPascal, sqlNameToPascal } from "../drizzle/naming.js";
import { generateDrizzleModule } from "../drizzle/generate-module.js";
import type { IdColumnImport } from "../drizzle/types.js";
import { DEFAULT_HEADER } from "../drizzle/types.js";
import { toParityEsm } from "./parity-esm.js";

const PGSQL_LABEL = "Pgsql" as const;

function parityDrizzleCacheDir(packageRoot: string): string {
  return path.join(packageRoot, "node_modules", ".cache", "eristack-schema");
}

const SQLITE_LABEL = "Sqlite" as const;

export async function loadSqliteTablesFromIr(
  input: TableSetIR | readonly TableIR[],
  options?: {
    readonly idColumn?: IdColumnImport;
    readonly packageRoot?: string;
    readonly tempDir?: string;
    /** Other table sets of the same config; needed when this set has cross-set foreign keys. */
    readonly siblings?: readonly TableSetIR[];
  },
): Promise<Record<string, unknown>> {
  const code = generateDrizzleModule(input, {
    dialects: ["sqlite"],
    header: DEFAULT_HEADER,
    ...(options?.idColumn ? { idColumn: options.idColumn } : {}),
  });

  const packageRoot = path.resolve(options?.packageRoot ?? process.cwd());
  const dir =
    options?.tempDir ??
    path.join(
      parityDrizzleCacheDir(packageRoot),
      `drizzle-sqlite-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    );
  mkdirSync(dir, { recursive: true });
  const modPath = path.join(dir, "tables.generated.mjs");
  writeFileSync(modPath, toParityEsm(code), "utf8");

  try {
    const mod = await import(`${pathToFileURL(modPath).href}?t=${Date.now()}`);
    const refs = await loadRefs(input, options, loadSqliteTablesFromIr);
    return loadSqliteFromModule(mod, input, refs);
  } finally {
    if (!options?.tempDir) {
      try {
        rmSync(dir, { recursive: true, force: true });
      } catch {
        /* best-effort */
      }
    }
  }
}

type TableLoader = (
  input: TableSetIR | readonly TableIR[],
  options?: {
    readonly idColumn?: IdColumnImport;
    readonly packageRoot?: string;
    readonly tempDir?: string;
    readonly siblings?: readonly TableSetIR[];
  },
) => Promise<Record<string, unknown>>;

/** Tables of every set this set references, keyed by area (the `refs` argument of its generated factory). */
async function loadRefs(
  input: TableSetIR | readonly TableIR[],
  options: { idColumn?: IdColumnImport; packageRoot?: string; siblings?: readonly TableSetIR[] } | undefined,
  load: TableLoader,
): Promise<Record<string, unknown>> {
  if (Array.isArray(input)) return {};
  const set = input as TableSetIR;
  const areas = new Set<string>();
  for (const table of Object.values(set.tables)) {
    for (const fk of table.foreignKeys ?? []) {
      if (fk.references.area !== undefined) areas.add(fk.references.area);
    }
  }
  const refs: Record<string, unknown> = {};
  for (const area of areas) {
    const sibling = options?.siblings?.find((s) => s.area === area);
    if (!sibling) throw new Error(`Parity needs table set "${area}" (referenced by ${set.area}) in siblings`);
    refs[area] = await load(sibling, { ...options, siblings: options?.siblings });
  }
  return refs;
}

function loadSqliteFromModule(
  mod: Record<string, unknown>,
  input: TableSetIR | readonly TableIR[],
  refs: Record<string, unknown>,
): Record<string, unknown> {
  if (Array.isArray(input)) {
    const out: Record<string, unknown> = {};
    for (const table of input) {
      const pascal = sqlNameToPascal(table.name);
      const fn = mod[`create${SQLITE_LABEL}${pascal}Table`];
      if (typeof fn !== "function") {
        throw new Error(`Generated module missing createSqlite${pascal}Table`);
      }
      out[table.name] = fn();
    }
    return out;
  }

  const set = input as TableSetIR;
  if (set.naming.mode === "fixed") {
    const fnName = `create${SQLITE_LABEL}${areaToPascal(set.area)}Tables`;
    const fn = mod[fnName];
    if (typeof fn !== "function") throw new Error(`Generated module missing ${fnName}`);
    return fn(refs);
  }
  if (set.naming.mode === "prefix") {
    const fnName = `create${SQLITE_LABEL}${areaToPascal(set.area)}Tables`;
    const fn = mod[fnName];
    if (typeof fn !== "function") {
      throw new Error(`Generated module missing ${fnName}`);
    }
    return fn(set.naming.default);
  }

  const out: Record<string, unknown> = {};
  for (const [key, table] of Object.entries(set.tables)) {
    const pascal = sqlNameToPascal(table.name);
    const fn = mod[`create${SQLITE_LABEL}${pascal}Table`];
    if (typeof fn !== "function") {
      throw new Error(`Generated module missing createSqlite${pascal}Table for ${key}`);
    }
    out[key] = fn();
  }
  return out;
}

export async function loadPgsqlTablesFromIr(
  input: TableSetIR | readonly TableIR[],
  options?: {
    readonly idColumn?: IdColumnImport;
    readonly packageRoot?: string;
    readonly tempDir?: string;
    /** Other table sets of the same config; needed when this set has cross-set foreign keys. */
    readonly siblings?: readonly TableSetIR[];
  },
): Promise<Record<string, unknown>> {
  const code = generateDrizzleModule(input, {
    dialects: ["pgsql"],
    header: DEFAULT_HEADER,
    ...(options?.idColumn ? { idColumn: options.idColumn } : {}),
  });

  const packageRoot = path.resolve(options?.packageRoot ?? process.cwd());
  const dir =
    options?.tempDir ??
    path.join(
      parityDrizzleCacheDir(packageRoot),
      `drizzle-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    );
  mkdirSync(dir, { recursive: true });
  const modPath = path.join(dir, "tables.generated.mjs");
  writeFileSync(modPath, toParityEsm(code), "utf8");

  try {
    const mod = await import(`${pathToFileURL(modPath).href}?t=${Date.now()}`);
    const refs = await loadRefs(input, options, loadPgsqlTablesFromIr);
    return loadFromModule(mod, input, refs);
  } finally {
    if (!options?.tempDir) {
      try {
        rmSync(dir, { recursive: true, force: true });
      } catch {
        /* best-effort */
      }
    }
  }
}

function loadFromModule(
  mod: Record<string, unknown>,
  input: TableSetIR | readonly TableIR[],
  refs: Record<string, unknown>,
): Record<string, unknown> {
  if (Array.isArray(input)) {
    const out: Record<string, unknown> = {};
    for (const table of input) {
      const pascal = sqlNameToPascal(table.name);
      const fn = mod[`createPgsql${pascal}Table`];
      if (typeof fn !== "function") {
        throw new Error(`Generated module missing createPgsql${pascal}Table`);
      }
      out[table.name] = fn();
    }
    return out;
  }

  const set = input as TableSetIR;
  if (set.naming.mode === "fixed") {
    const fnName = `create${PGSQL_LABEL}${areaToPascal(set.area)}Tables`;
    const fn = mod[fnName];
    if (typeof fn !== "function") throw new Error(`Generated module missing ${fnName}`);
    return fn(refs);
  }
  if (set.naming.mode === "prefix") {
    const fnName = `create${PGSQL_LABEL}${areaToPascal(set.area)}Tables`;
    const fn = mod[fnName];
    if (typeof fn !== "function") {
      throw new Error(`Generated module missing ${fnName}`);
    }
    return fn(set.naming.default);
  }

  const out: Record<string, unknown> = {};
  for (const [key, table] of Object.entries(set.tables)) {
    const pascal = sqlNameToPascal(table.name);
    const fn = mod[`createPgsql${pascal}Table`];
    if (typeof fn !== "function") {
      throw new Error(`Generated module missing createPgsql${pascal}Table for ${key}`);
    }
    out[key] = fn();
  }
  return out;
}

export { parityDrizzleCacheDir };