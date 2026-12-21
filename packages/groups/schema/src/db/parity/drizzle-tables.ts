import { mkdirSync, writeFileSync } from "node:fs";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { pathToFileURL } from "node:url";
import type { TableIR, TableSetIR } from "../ir.js";
import { areaToPascal, sqlNameToPascal } from "../drizzle/naming.js";
import { generateDrizzleModule } from "../drizzle/generate-module.js";
import type { IdColumnImport } from "../drizzle/types.js";
import { DEFAULT_HEADER, DEFAULT_ID_COLUMN, DEFAULT_MONEY_AMOUNT_COLUMN } from "../drizzle/types.js";

const PGSQL_LABEL = "Pgsql" as const;

export async function loadPgsqlTablesFromIr(
  input: TableSetIR | readonly TableIR[],
  options?: {
    readonly idColumn?: IdColumnImport;
    readonly moneyAmountColumn?: IdColumnImport;
    readonly tempDir?: string;
  },
): Promise<Record<string, unknown>> {
  const idColumn = options?.idColumn ?? DEFAULT_ID_COLUMN;
  const moneyAmountColumn = options?.moneyAmountColumn ?? DEFAULT_MONEY_AMOUNT_COLUMN;
  const code = generateDrizzleModule(input, {
    dialects: ["pgsql"],
    header: DEFAULT_HEADER,
    idColumn,
    moneyAmountColumn,
  });

  const dir = options?.tempDir ?? mkdtempSync(path.join(tmpdir(), "eristack-schema-drizzle-"));
  mkdirSync(dir, { recursive: true });
  const modPath = path.join(dir, "tables.generated.ts");
  writeFileSync(modPath, code, "utf8");

  const mod = await import(`${pathToFileURL(modPath).href}?t=${Date.now()}`);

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