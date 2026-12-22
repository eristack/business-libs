import { SchemaDefinitionErrorCode, schemaError } from "../core/errors.js";
import type { TableIR, TableSetIR } from "./ir.js";
import { TABLE_IR_VERSION } from "./ir.js";
import { normalizeTable, type TableDef } from "./normalize-table.js";
import { resolveRelations } from "./relations.js";

export interface PrefixParam {
  readonly param: string;
  readonly default: string;
}

export interface TableNameParam {
  readonly default: string;
}

export interface TableSetDefInput {
  readonly area: string;
  readonly prefix?: PrefixParam;
  readonly tableNameParam?: TableNameParam;
  /** App-owned tables with fixed names (no prefix / table-name parameter). Needed for cross-set foreign keys. */
  readonly fixedNames?: true;
  readonly tables: Readonly<Record<string, TableDef>>;
}

export type TableSetDef = TableSetDefInput;

export interface NormalizeTableSetOptions {
  readonly prefix?: string;
  readonly tableName?: string;
}

export function defineTableSet<T extends TableSetDefInput>(def: T): T {
  return def;
}

export function defineTable<T extends TableDef>(def: T): T {
  return def;
}

export function normalizeTableSet(
  def: TableSetDef,
  options: NormalizeTableSetOptions = {},
): TableSetIR {
  const path = `tableSet(${def.area})`;
  const hasPrefix = def.prefix !== undefined;
  const hasTableName = def.tableNameParam !== undefined;
  const fixed = def.fixedNames === true;
  if ((hasPrefix || hasTableName) && fixed) {
    schemaError(
      SchemaDefinitionErrorCode.BOTH_TABLE_SET_NAMING_MODES,
      "fixedNames cannot be combined with prefix or tableNameParam",
      path,
    );
  }
  if (hasPrefix && hasTableName) {
    schemaError(
      SchemaDefinitionErrorCode.BOTH_TABLE_SET_NAMING_MODES,
      "Use either prefix or tableNameParam naming, not both",
      path,
    );
  }
  if (!hasPrefix && !hasTableName && !fixed) {
    schemaError(
      SchemaDefinitionErrorCode.MISSING_TABLE_SET_NAMING_MODE,
      "Table set requires prefix or tableNameParam naming mode",
      path,
    );
  }

  const prefixValue = options.prefix ?? def.prefix?.default;
  const tableValue = options.tableName ?? def.tableNameParam?.default;

  const tables: Record<string, TableIR> = {};
  for (const [key, tableDef] of Object.entries(def.tables)) {
    tables[key] = normalizeTable(tableDef, {
      prefix: hasPrefix ? prefixValue : undefined,
      table: hasTableName ? tableValue : undefined,
    });
  }

  const set: TableSetIR = {
    schemaVersion: TABLE_IR_VERSION,
    area: def.area,
    naming: fixed
      ? { mode: "fixed" }
      : hasPrefix
      ? {
          mode: "prefix",
          param: def.prefix!.param,
          default: def.prefix!.default,
        }
      : {
          mode: "tableName",
          default: def.tableNameParam!.default,
        },
    tables,
  };
  return resolveRelations([set], { partial: true })[0]!;
}