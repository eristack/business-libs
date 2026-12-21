import path from "node:path";
import { pathToFileURL } from "node:url";
import type { TableIR, TableSetIR } from "./ir.js";
import { normalizeTable, type TableDef } from "./normalize-table.js";
import { normalizeTableSet, type TableSetDef } from "./table-set.js";

function isTableSetDef(value: unknown): value is TableSetDef {
  if (!value || typeof value !== "object") return false;
  const v = value as Record<string, unknown>;
  return typeof v.area === "string" && v.tables !== undefined && typeof v.tables === "object";
}

function isTableDef(value: unknown): value is TableDef {
  if (!value || typeof value !== "object") return false;
  const v = value as Record<string, unknown>;
  return typeof v.name === "string" && v.columns !== undefined;
}

function tablesRecordToIr(tables: Readonly<Record<string, TableDef>>): TableSetIR {
  const normalized: Record<string, TableIR> = {};
  for (const [key, def] of Object.entries(tables)) {
    normalized[key] = normalizeTable(def, {});
  }
  return {
    schemaVersion: 1,
    area: "tables",
    naming: { mode: "tableName", default: "tables" },
    tables: normalized,
  };
}

function resolveTablesExport(exported: unknown, definitionPath: string): TableSetIR {
  if (isTableSetDef(exported)) {
    return normalizeTableSet(exported);
  }
  if (Array.isArray(exported)) {
    if (exported.length === 0 || !isTableDef(exported[0])) {
      throw new Error(
        `${definitionPath}: tables export must be TableSetDef, TableDef[], or Record<string, TableDef>`,
      );
    }
    const record: Record<string, TableDef> = {};
    for (const t of exported) {
      record[t.name] = t;
    }
    return tablesRecordToIr(record);
  }
  if (exported && typeof exported === "object") {
    const entries = Object.entries(exported as Record<string, unknown>);
    if (entries.length === 0 || !isTableDef(entries[0]![1])) {
      throw new Error(
        `${definitionPath}: tables export must be TableSetDef, TableDef[], or Record<string, TableDef>`,
      );
    }
    return tablesRecordToIr(exported as Record<string, TableDef>);
  }
  throw new Error(`${definitionPath}: definition module must export named \`tables\``);
}

export async function loadDefinitionIr(definitionPath: string): Promise<TableSetIR> {
  const ext = path.extname(definitionPath);
  let mod: Record<string, unknown>;
  if (ext === ".ts") {
    let tsImport: (url: string, parent?: string) => Promise<Record<string, unknown>>;
    try {
      const tsx = await import("tsx/esm/api");
      tsImport = tsx.tsImport as (url: string, parent?: string) => Promise<Record<string, unknown>>;
    } catch {
      throw new Error(
        `Cannot load TypeScript definition ${definitionPath}: install \`tsx\` or use a .mjs definition`,
      );
    }
    mod = await tsImport(pathToFileURL(definitionPath).href, import.meta.url);
  } else {
    mod = await import(pathToFileURL(definitionPath).href);
  }
  if (!("tables" in mod)) {
    throw new Error(`${definitionPath}: definition module must export named \`tables\``);
  }
  return resolveTablesExport(mod.tables, definitionPath);
}