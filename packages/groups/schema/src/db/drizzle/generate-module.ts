import type { IndexIR, TableIR, TableSetIR } from "../ir.js";
import { emitColumnExpr } from "./emit-column.js";
import {
  areaToPascal,
  dialectImportPrefix,
  dialectLabel,
  sqlNameToPascal,
} from "./naming.js";
import type {
  DrizzleDialectId,
  GenerateDrizzleInput,
  GenerateDrizzleModuleOptions,
  IdColumnImport,
} from "./types.js";
import { DEFAULT_HEADER, DEFAULT_ID_COLUMN, DEFAULT_MONEY_AMOUNT_COLUMN } from "./types.js";

const ALL_DIALECTS: readonly DrizzleDialectId[] = ["pgsql", "mysql", "sqlite"];

interface ResolvedSet {
  readonly mode: "prefix" | "tableName" | "standalone";
  readonly area?: string;
  readonly prefixDefault?: string;
  readonly tableNameDefault?: string;
  readonly tables: Readonly<Record<string, TableIR>>;
}

function resolveInput(input: GenerateDrizzleInput): ResolvedSet {
  if (Array.isArray(input)) {
    const tables: Record<string, TableIR> = {};
    for (const table of input) {
      tables[table.name] = table;
    }
    return { mode: "tableName", area: "tables", tables };
  }
  const set = input as TableSetIR;
  if (set.naming.mode === "prefix") {
    return {
      mode: "prefix",
      area: set.area,
      prefixDefault: set.naming.default,
      tables: set.tables,
    };
  }
  return {
    mode: "tableName",
    area: set.area,
    tableNameDefault: set.naming.default,
    tables: set.tables,
  };
}

function tableNameExpr(
  resolved: ResolvedSet,
  _tableKey: string,
  table: TableIR,
): string {
  if (resolved.mode === "prefix" && resolved.prefixDefault) {
    const p = resolved.prefixDefault;
    const suffix = table.name.startsWith(`${p}_`) ? table.name.slice(p.length + 1) : table.name;
    return `\`\${prefix}_${suffix}\``;
  }
  if (resolved.mode === "tableName") {
    return "tableName";
  }
  return JSON.stringify(table.name);
}

function indexNameExpr(
  resolved: ResolvedSet,
  table: TableIR,
  index: IndexIR,
  tableNameParam: "prefix" | "tableName" | "literal",
): string {
  if (tableNameParam === "prefix" && resolved.prefixDefault) {
    if (index.name.startsWith(`${resolved.prefixDefault}_`)) {
      const tail = index.name.slice(resolved.prefixDefault.length + 1);
      return `\`\${prefix}_${tail}\``;
    }
  }
  if (tableNameParam === "tableName") {
    if (index.name.startsWith(table.name)) {
      return `\`\${tableName}${index.name.slice(table.name.length)}\``;
    }
  }
  return JSON.stringify(index.name);
}

function needsImports(dialect: DrizzleDialectId, tables: readonly TableIR[]): Set<string> {
  const symbols = new Set<string>([`${dialectImportPrefix(dialect)}Table`]);
  for (const table of tables) {
    for (const col of table.columns) {
      switch (col.kind) {
        case "id":
          break;
        case "text":
          if (dialect === "pgsql") {
            symbols.add("text");
            if (
              col.sqlName === "currency" &&
              col.maxLength !== undefined &&
              table.name.endsWith("cost_layers")
            ) {
              symbols.add("varchar");
            }
          } else if (dialect === "mysql") {
            if (col.maxLength !== undefined) symbols.add("varchar");
            else symbols.add("text");
          } else {
            symbols.add("text");
          }
          break;
        case "int":
          symbols.add("integer");
          if (dialect === "mysql") symbols.add("int");
          break;
        case "bigint":
          symbols.add("bigint");
          break;
        case "bool":
          symbols.add("boolean");
          if (dialect === "sqlite") symbols.add("integer");
          break;
        case "timestamp":
          if (dialect === "pgsql") symbols.add("timestamp");
          else if (dialect === "mysql") symbols.add("datetime");
          else if (col.mode === "iso") symbols.add("text");
          else symbols.add("integer");
          break;
        case "json":
          if (dialect === "pgsql") symbols.add("jsonb");
          else if (dialect === "mysql") symbols.add("json");
          else symbols.add("text");
          break;
        default:
          break;
      }
    }
    if (table.indexes.length) {
      for (const idx of table.indexes) {
        symbols.add(idx.unique ? "uniqueIndex" : "index");
      }
    }
    if (table.primaryKey.length > 1) {
      symbols.add("primaryKey");
    }
  }
  return symbols;
}

function aliasImports(dialect: DrizzleDialectId, symbols: Set<string>): string[] {
  const p = dialectImportPrefix(dialect);
  const lineSet = new Set<string>();
  const tableFn = `${p}Table`;
  lineSet.add(`${tableFn} as ${tableFn}`);
  const ordered = [...symbols].sort();
  for (const sym of ordered) {
    if (sym === "integer" && dialect === "pgsql") {
      lineSet.add(`integer as pgInteger`);
      continue;
    }
    if (sym === "integer" && dialect === "sqlite") {
      lineSet.add(`integer as sqliteInteger`);
      continue;
    }
    if (sym === "text") {
      const alias =
        dialect === "pgsql" ? "pgText" : dialect === "mysql" ? "mysqlText" : "sqliteText";
      lineSet.add(`text as ${alias}`);
      continue;
    }
    if (sym === "varchar") {
      if (dialect === "pgsql") lineSet.add(`varchar as pgVarchar`);
      else if (dialect === "mysql") lineSet.add(`varchar as mysqlVarchar`);
      continue;
    }
    if (sym === "int") {
      lineSet.add(`int as mysqlInt`);
      continue;
    }
    if (sym === "bigint") {
      if (dialect === "pgsql") lineSet.add(`bigint as pgBigint`);
      else lineSet.add(`bigint as mysqlBigint`);
      continue;
    }
    if (sym === "boolean") {
      if (dialect === "pgsql") lineSet.add(`boolean as pgBoolean`);
      else if (dialect === "mysql") lineSet.add(`boolean as mysqlBoolean`);
      continue;
    }
    if (sym === "timestamp") {
      lineSet.add(`timestamp as pgTimestamp`);
      continue;
    }
    if (sym === "datetime") {
      lineSet.add(`datetime as mysqlDatetime`);
      continue;
    }
    if (sym === "jsonb") {
      lineSet.add(`jsonb as pgJsonb`);
      continue;
    }
    if (sym === "json") {
      lineSet.add(`json as mysqlJson`);
      continue;
    }
    if (sym === "uniqueIndex") {
      const alias =
        dialect === "pgsql" ? "pgUniqueIndex" : dialect === "mysql" ? "mysqlUniqueIndex" : "sqliteUniqueIndex";
      lineSet.add(`uniqueIndex as ${alias}`);
      continue;
    }
    if (sym === "index") {
      const alias = dialect === "pgsql" ? "pgIndex" : dialect === "mysql" ? "mysqlIndex" : "sqliteIndex";
      lineSet.add(`index as ${alias}`);
      continue;
    }
    if (sym === "primaryKey") {
      const alias =
        dialect === "pgsql" ? "pgPrimaryKey" : dialect === "mysql" ? "mysqlPrimaryKey" : "sqlitePrimaryKey";
      lineSet.add(`primaryKey as ${alias}`);
    }
  }
  return [...lineSet].sort();
}

function emitTableBuilder(
  table: TableIR,
  tableVar: string,
  dialect: DrizzleDialectId,
  idColumn: IdColumnImport,
  moneyAmountColumn: IdColumnImport,
  tableNameExpression: string,
  nameParam: "prefix" | "tableName" | "literal",
  resolved: ResolvedSet,
): string {
  const p = dialectImportPrefix(dialect);
  const tableFn = `${p}Table`;
  const compositePk = table.primaryKey.length > 1;
  const lines: string[] = [];
  lines.push(`  const ${tableVar} = ${tableFn}(`);
  lines.push(`    ${tableNameExpression},`);
  lines.push(`    {`);
  for (const col of table.columns) {
    if (col.propertyName === "unitCostAmount" && col.sqlName === "unit_cost_amount") {
      lines.push(`      ...${moneyAmountColumn.name}("${dialect}", "unitCost"),`);
      continue;
    }
    lines.push(
      `      ${col.propertyName}: ${emitColumnExpr(col, dialect, idColumn, compositePk, table.name)},`,
    );
  }
  lines.push(`    },`);

  const extras: string[] = [];
  if (table.primaryKey.length > 1) {
    const cols = table.primaryKey.map((c) => `t.${c}`).join(", ");
    extras.push(
      `    (t) => [${dialect === "pgsql" ? "pg" : dialect === "mysql" ? "mysql" : "sqlite"}PrimaryKey({ columns: [${cols}] })],`,
    );
  } else if (table.indexes.length > 0) {
    const idxLines = table.indexes.map((idx) => {
      const idxFn =
        dialect === "pgsql" ? "pgUniqueIndex" : dialect === "mysql" ? "mysqlUniqueIndex" : "sqliteUniqueIndex";
      const nonUnique = !idx.unique;
      const fn = nonUnique
        ? dialect === "pgsql"
          ? "pgIndex"
          : dialect === "mysql"
            ? "mysqlIndex"
            : "sqliteIndex"
        : idxFn;
      const onCols = idx.columns.map((c) => `t.${c}`).join(", ");
      const name = indexNameExpr(resolved, table, idx, nameParam);
      return `${fn}(${name}).on(${onCols})`;
    });
    extras.push(`    (t) => [${idxLines.join(", ")}],`);
  }

  if (extras.length) {
    lines.push(...extras);
  }
  lines.push(`  );`);
  return lines.join("\n");
}

function emitPrefixMode(
  resolved: ResolvedSet,
  dialect: DrizzleDialectId,
  idColumn: IdColumnImport,
  moneyAmountColumn: IdColumnImport,
  exportPrefix: string,
): string[] {
  const areaPascal = areaToPascal(resolved.area ?? "Tables");
  const fn = `${exportPrefix}create${dialectLabel(dialect)}${areaPascal}Tables`;
  const lines: string[] = [];
  lines.push(`export function ${fn}(prefix = ${JSON.stringify(resolved.prefixDefault)}) {`);
  for (const [key, table] of Object.entries(resolved.tables)) {
    lines.push(
      emitTableBuilder(
        table,
        key,
        dialect,
        idColumn,
        moneyAmountColumn,
        tableNameExpr(resolved, key, table),
        "prefix",
        resolved,
      ),
    );
  }
  lines.push(`  return { ${Object.keys(resolved.tables).join(", ")} };`);
  lines.push(`}`);
  lines.push(
    `export type ${exportPrefix}${dialectLabel(dialect)}${areaPascal}Tables = ReturnType<typeof ${fn}>;`,
  );
  return lines;
}

function emitTableNameMode(
  resolved: ResolvedSet,
  dialect: DrizzleDialectId,
  idColumn: IdColumnImport,
  moneyAmountColumn: IdColumnImport,
  exportPrefix: string,
): string[] {
  const out: string[] = [];
  for (const table of Object.values(resolved.tables)) {
    const pascal = sqlNameToPascal(table.name);
    const fn = `${exportPrefix}create${dialectLabel(dialect)}${pascal}Table`;
    out.push(`export function ${fn}(tableName = ${JSON.stringify(table.name)}) {`);
    out.push(
      emitTableBuilder(
        table,
        "table",
        dialect,
        idColumn,
        moneyAmountColumn,
        "tableName",
        "tableName",
        resolved,
      ),
    );
    out.push(`  return table;`);
    out.push(`}`);
    out.push(
      `export type ${exportPrefix}${dialectLabel(dialect)}${pascal}Table = ReturnType<typeof ${fn}>;`,
    );
  }
  return out;
}

function emitStandalone(
  resolved: ResolvedSet,
  dialect: DrizzleDialectId,
  idColumn: IdColumnImport,
  moneyAmountColumn: IdColumnImport,
  exportPrefix: string,
): string[] {
  const out: string[] = [];
  for (const table of Object.values(resolved.tables)) {
    const pascal = sqlNameToPascal(table.name);
    const fn = `${exportPrefix}create${dialectLabel(dialect)}${pascal}Table`;
    out.push(`export function ${fn}(): ReturnType<typeof ${fn}> {`);
    out.push(
      emitTableBuilder(
        table,
        "table",
        dialect,
        idColumn,
        moneyAmountColumn,
        JSON.stringify(table.name),
        "literal",
        resolved,
      ),
    );
    out.push(`  return table;`);
    out.push(`}`);
    out.push(
      `export type ${exportPrefix}${dialectLabel(dialect)}${pascal}Table = ReturnType<typeof ${fn}>;`,
    );
  }
  return out;
}

export function generateDrizzleModule(
  input: GenerateDrizzleInput,
  options: GenerateDrizzleModuleOptions = {},
): string {
  const dialects = options.dialects ?? ALL_DIALECTS;
  const idColumn = options.idColumn ?? DEFAULT_ID_COLUMN;
  const moneyAmountColumn = options.moneyAmountColumn ?? DEFAULT_MONEY_AMOUNT_COLUMN;
  const header = options.header ?? DEFAULT_HEADER;
  const exportPrefix = options.exportPrefix ?? "";

  const resolved = resolveInput(input);
  const tableList = Object.values(resolved.tables);

  const needsIdImport = tableList.some((t) => t.columns.some((c) => c.kind === "id"));
  const needsMoneyImport = tableList.some((t) =>
    t.columns.some((c) => c.propertyName === "unitCostAmount" && c.sqlName === "unit_cost_amount"),
  );
  const parts: string[] = [header, ""];

  if (needsIdImport) {
    parts.push(`import { ${idColumn.name} } from ${JSON.stringify(idColumn.module)};`);
  }
  if (needsMoneyImport) {
    parts.push(
      `import { ${moneyAmountColumn.name} } from ${JSON.stringify(moneyAmountColumn.module)};`,
    );
  }
  if (needsIdImport || needsMoneyImport) {
    parts.push("");
  }

  for (const dialect of dialects) {
    const symbols = needsImports(dialect, tableList);
    const core =
      dialect === "pgsql"
        ? "drizzle-orm/pg-core"
        : dialect === "mysql"
          ? "drizzle-orm/mysql-core"
          : "drizzle-orm/sqlite-core";
    const importLines = aliasImports(dialect, symbols);
    parts.push(`import {`);
    for (const line of importLines) {
      parts.push(`  ${line},`);
    }
    parts.push(`} from ${JSON.stringify(core)};`);
    parts.push("");
  }

  for (const dialect of dialects) {
    if (resolved.mode === "prefix") {
      parts.push(...emitPrefixMode(resolved, dialect, idColumn, moneyAmountColumn, exportPrefix));
    } else if (resolved.mode === "tableName") {
      parts.push(
        ...emitTableNameMode(resolved, dialect, idColumn, moneyAmountColumn, exportPrefix),
      );
    } else {
      parts.push(...emitStandalone(resolved, dialect, idColumn, moneyAmountColumn, exportPrefix));
    }
    parts.push("");
  }

  if (resolved.mode === "prefix") {
    const areaPascal = areaToPascal(resolved.area ?? "Tables");
    parts.push(
      `export type ${exportPrefix}Any${areaPascal}Tables = ${dialects
        .map((d) => `${exportPrefix}${dialectLabel(d)}${areaPascal}Tables`)
        .join(" | ")};`,
    );
  } else if (resolved.mode === "tableName") {
    for (const table of tableList) {
      const pascal = sqlNameToPascal(table.name);
      parts.push(
        `export type ${exportPrefix}Any${pascal}Table = ${dialects
          .map((d) => `${exportPrefix}${dialectLabel(d)}${pascal}Table`)
          .join(" | ")};`,
      );
    }
  }

  return parts.join("\n").trimEnd() + "\n";
}