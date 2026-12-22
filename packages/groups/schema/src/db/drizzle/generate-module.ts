import { SchemaDefinitionErrorCode, schemaError } from "../../core/errors.js";
import { indexEntries, type ForeignKeyIR, type IndexIR, type TableIR, type TableSetIR } from "../ir.js";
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
import { DEFAULT_HEADER } from "./types.js";

const ALL_DIALECTS: readonly DrizzleDialectId[] = ["pgsql", "mysql", "sqlite"];

/** RFC 9562 UUID v7 — emitted once per module when id columns use the inline default (no idColumn import). */
const INLINE_UUID_V7_BLOCK = `function __eristackGenerateUuidV7(unixMs = Date.now()) {
  const rnd = new Uint8Array(10);
  globalThis.crypto.getRandomValues(rnd);
  const ts = BigInt(Math.trunc(unixMs));
  const bytes = new Uint8Array(16);
  bytes[0] = Number((ts >> 40n) & 0xffn);
  bytes[1] = Number((ts >> 32n) & 0xffn);
  bytes[2] = Number((ts >> 24n) & 0xffn);
  bytes[3] = Number((ts >> 16n) & 0xffn);
  bytes[4] = Number((ts >> 8n) & 0xffn);
  bytes[5] = Number(ts & 0xffn);
  bytes[6] = (rnd[0] & 0x0f) | 0x70;
  bytes[7] = rnd[1];
  bytes[8] = (rnd[2] & 0x3f) | 0x80;
  bytes[9] = rnd[3];
  bytes[10] = rnd[4];
  bytes[11] = rnd[5];
  bytes[12] = rnd[6];
  bytes[13] = rnd[7];
  bytes[14] = rnd[8];
  bytes[15] = rnd[9];
  const hex = [...bytes].map((b) => b.toString(16).padStart(2, "0")).join("");
  return \`\${hex.slice(0, 8)}-\${hex.slice(8, 12)}-\${hex.slice(12, 16)}-\${hex.slice(16, 20)}-\${hex.slice(20)}\`;
}
`;

interface ResolvedSet {
  readonly mode: "prefix" | "tableName" | "standalone" | "fixed";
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
  if (set.naming.mode === "fixed") {
    return { mode: "fixed", area: set.area, tables: set.tables };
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

const DIALECT_COLUMN_TYPE: Record<DrizzleDialectId, string> = {
  pgsql: "AnyPgColumn",
  mysql: "AnyMySqlColumn",
  sqlite: "AnySQLiteColumn",
};

function jsKey(key: string): string {
  return /^[A-Za-z_$][\w$]*$/.test(key) ? `.${key}` : `[${JSON.stringify(key)}]`;
}

/** Expression for the target column of a foreign key, as seen inside the table factory. */
function targetColumnExpr(
  resolved: ResolvedSet,
  fk: ForeignKeyIR,
  column: string,
  tableVar: string,
  localVar: string,
): string {
  const ref = fk.references;
  if (ref.area !== undefined) {
    return `refs${jsKey(ref.area)}${jsKey(ref.table)}${jsKey(column)}`;
  }
  const targetVar = resolved.mode === "prefix" || resolved.mode === "fixed" ? ref.table : tableVar;
  return `${targetVar === tableVar ? localVar : targetVar}${jsKey(column)}`;
}

function externalRefsType(
  tables: readonly TableIR[],
  dialect: DrizzleDialectId,
): string | undefined {
  const byArea = new Map<string, Map<string, Set<string>>>();
  for (const t of tables) {
    for (const fk of t.foreignKeys ?? []) {
      if (fk.references.area === undefined) continue;
      const areaMap = byArea.get(fk.references.area) ?? new Map<string, Set<string>>();
      const cols = areaMap.get(fk.references.table) ?? new Set<string>();
      for (const c of fk.references.columns) cols.add(c);
      areaMap.set(fk.references.table, cols);
      byArea.set(fk.references.area, areaMap);
    }
  }
  if (byArea.size === 0) return undefined;
  const colType = DIALECT_COLUMN_TYPE[dialect];
  const areas = [...byArea.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([area, tablesMap]) => {
      const tableParts = [...tablesMap.entries()]
        .sort(([a], [b]) => a.localeCompare(b))
        .map(([key, cols]) => {
          const colParts = [...cols].sort().map((c) => `${JSON.stringify(c)}: ${colType}`);
          return `${JSON.stringify(key)}: { ${colParts.join("; ")} }`;
        });
      return `${JSON.stringify(area)}: { ${tableParts.join("; ")} }`;
    });
  return `{ ${areas.join("; ")} }`;
}

function isPlainIndex(idx: IndexIR): boolean {
  return idx.entries === undefined && idx.where === undefined;
}

function sqlTemplate(source: string, varName: string): string {
  const body = source
    .replace(/\\/g, "\\\\")
    .replace(/`/g, "\\`")
    .replace(/\$\{/g, "\\${")
    .replace(/\{([^}]+)\}/g, (_m, prop: string) => `\${${varName}.${prop}}`);
  return `sql\`${body}\``;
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

function needsImports(
  dialect: DrizzleDialectId,
  tables: readonly TableIR[],
  idColumn: IdColumnImport | undefined,
): Set<string> {
  const symbols = new Set<string>([`${dialectImportPrefix(dialect)}Table`]);
  for (const table of tables) {
    for (const col of table.columns) {
      switch (col.kind) {
        case "id":
          if (!idColumn) {
            if (dialect === "pgsql") symbols.add("uuid");
            else if (dialect === "mysql") symbols.add("char");
            else symbols.add("text");
          }
          break;
        case "text":
          if (dialect === "pgsql") {
            symbols.add("text");
            if (col.varchar === true && col.maxLength !== undefined) {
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
        case "decimal":
          if (dialect === "pgsql") symbols.add("numeric");
          else if (dialect === "mysql") symbols.add("decimal");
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
    for (const fk of table.foreignKeys ?? []) {
      symbols.add("AnyColumn");
      if (fk.columns.length > 1 || fk.explicitName === true) symbols.add("foreignKey");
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
    if (sym === "numeric") {
      lineSet.add(`numeric as pgNumeric`);
      continue;
    }
    if (sym === "decimal") {
      lineSet.add(`decimal as mysqlDecimal`);
      continue;
    }
    if (sym === "uuid") {
      lineSet.add(`uuid as pgUuid`);
      continue;
    }
    if (sym === "char") {
      lineSet.add(`char as mysqlChar`);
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
    if (sym === "foreignKey") {
      lineSet.add(`foreignKey as ${p}ForeignKey`);
    }
    if (sym === "AnyColumn") {
      lineSet.add(`type ${DIALECT_COLUMN_TYPE[dialect]}`);
    }
  }
  return [...lineSet].sort();
}

function emitTableBuilder(
  table: TableIR,
  tableVar: string,
  dialect: DrizzleDialectId,
  idColumn: IdColumnImport | undefined,
  tableNameExpression: string,
  nameParam: "prefix" | "tableName" | "literal",
  resolved: ResolvedSet,
): string {
  const p = dialectImportPrefix(dialect);
  const tableFn = `${p}Table`;
  const compositePk = table.primaryKey.length > 1;
  const colType = DIALECT_COLUMN_TYPE[dialect];
  const fks = table.foreignKeys ?? [];
  const inlineFks = new Map<string, ForeignKeyIR>();
  const tableFks: ForeignKeyIR[] = [];
  for (const fk of fks) {
    if (fk.columns.length === 1 && fk.explicitName !== true) inlineFks.set(fk.columns[0]!, fk);
    else tableFks.push(fk);
  }
  const actions = (fk: ForeignKeyIR): string => {
    const parts: string[] = [];
    if (fk.onDelete !== undefined) parts.push(`onDelete: ${JSON.stringify(fk.onDelete)}`);
    if (fk.onUpdate !== undefined) parts.push(`onUpdate: ${JSON.stringify(fk.onUpdate)}`);
    return parts.join(", ");
  };
  const lines: string[] = [];
  lines.push(`  const ${tableVar} = ${tableFn}(`);
  lines.push(`    ${tableNameExpression},`);
  lines.push(`    {`);
  const fkColumns = new Set(fks.flatMap((fk) => fk.columns));
  for (const col of table.columns) {
    let expr = emitColumnExpr(col, dialect, idColumn, compositePk, fkColumns.has(col.propertyName));
    const fk = inlineFks.get(col.propertyName);
    if (fk) {
      const target = targetColumnExpr(resolved, fk, fk.references.columns[0]!, tableVar, tableVar);
      const act = actions(fk);
      expr += `.references((): ${colType} => ${target}${act ? `, { ${act} }` : ""})`;
    }
    lines.push(`      ${col.propertyName}: ${expr},`);
  }
  lines.push(`    },`);

  const entries: string[] = [];
  if (compositePk) {
    const cols = table.primaryKey.map((c) => `t.${c}`).join(", ");
    entries.push(`${p}PrimaryKey({ columns: [${cols}] })`);
  }
  for (const idx of table.indexes) {
    if (dialect === "mysql") {
      if (idx.where !== undefined) {
        schemaError(
          SchemaDefinitionErrorCode.MYSQL_PARTIAL_INDEX_UNSUPPORTED,
          `MySQL has no partial indexes (${table.name}.${idx.name}); drop the dialect or the where clause`,
          `table(${table.name}).indexes.${idx.name}`,
        );
      }
      if (indexEntries(idx).some((e) => e.expression !== undefined)) {
        schemaError(
          SchemaDefinitionErrorCode.MYSQL_EXPRESSION_INDEX_UNSUPPORTED,
          `Expression indexes are not generated for MySQL (${table.name}.${idx.name}); drop the dialect or the expression`,
          `table(${table.name}).indexes.${idx.name}`,
        );
      }
    }
    const unique = idx.unique;
    const fn = `${p}${unique ? "UniqueIndex" : "Index"}`;
    const name = indexNameExpr(resolved, table, idx, nameParam);
    const items = indexEntries(idx).map((e) => {
      if (e.expression !== undefined) return sqlTemplate(e.expression, "t");
      if (e.order !== "desc") return `t.${e.column}`;
      // Only pg-core columns carry `.desc()`; MySQL and SQLite take it as a SQL fragment.
      return dialect === "pgsql" ? `t.${e.column}.desc()` : "sql`${t." + e.column + "} desc`";
    });
    const where = idx.where !== undefined ? `.where(${sqlTemplate(idx.where, "t")})` : "";
    entries.push(`${fn}(${name}).on(${items.join(", ")})${where}`);
  }
  for (const fk of tableFks) {
    const local = fk.columns.map((c) => `t.${c}`).join(", ");
    const foreign = fk.references.columns
      .map((c) => targetColumnExpr(resolved, fk, c, tableVar, "t"))
      .join(", ");
    const parts = [`columns: [${local}]`, `foreignColumns: [${foreign}]`];
    if (fk.explicitName === true) parts.push(`name: ${JSON.stringify(fk.name)}`);
    const act = actions(fk);
    const call = `${p}ForeignKey({ ${parts.join(", ")} })`;
    entries.push(
      act
        ? `${call}${fk.onDelete !== undefined ? `.onDelete(${JSON.stringify(fk.onDelete)})` : ""}${fk.onUpdate !== undefined ? `.onUpdate(${JSON.stringify(fk.onUpdate)})` : ""}`
        : call,
    );
  }

  if (entries.length > 0) {
    const legacy =
      fks.length === 0 &&
      table.indexes.every(isPlainIndex) &&
      !(compositePk && table.indexes.length > 0);
    if (legacy) {
      lines.push(`    (t) => [${entries.join(", ")}],`);
    } else {
      lines.push(`    (t) => [`);
      for (const e of entries) lines.push(`      ${e},`);
      lines.push(`    ],`);
    }
  }
  lines.push(`  );`);
  return lines.join("\n");
}

function emitPrefixMode(
  resolved: ResolvedSet,
  dialect: DrizzleDialectId,
  idColumn: IdColumnImport | undefined,
  exportPrefix: string,
): string[] {
  const areaPascal = areaToPascal(resolved.area ?? "Tables");
  const fn = `${exportPrefix}create${dialectLabel(dialect)}${areaPascal}Tables`;
  const lines: string[] = [];
  const refsType =
    resolved.mode === "fixed" ? externalRefsType(Object.values(resolved.tables), dialect) : undefined;
  const params =
    resolved.mode === "fixed"
      ? refsType
        ? `refs: ${refsType}`
        : ""
      : `prefix = ${JSON.stringify(resolved.prefixDefault)}`;
  lines.push(`export function ${fn}(${params}) {`);
  for (const [key, table] of Object.entries(resolved.tables)) {
    lines.push(
      emitTableBuilder(
        table,
        key,
        dialect,
        idColumn,
        tableNameExpr(resolved, key, table),
        resolved.mode === "fixed" ? "literal" : "prefix",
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
  idColumn: IdColumnImport | undefined,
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
  idColumn: IdColumnImport | undefined,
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
  const idColumn = options.idColumn;
  const header = options.header ?? DEFAULT_HEADER;
  const exportPrefix = options.exportPrefix ?? "";

  const resolved = resolveInput(input);
  const tableList = Object.values(resolved.tables);

  const hasIdColumns = tableList.some((t) => t.columns.some((c) => c.kind === "id"));
  const needsIdImport = idColumn !== undefined && hasIdColumns;
  const needsInlineUuidV7 = idColumn === undefined && hasIdColumns;
  const parts: string[] = [header, ""];

  if (
    tableList.some((t) =>
      t.indexes.some(
        (i) =>
          i.where !== undefined ||
          i.entries?.some((e) => e.expression !== undefined || (e.order === "desc" && !dialects.every((d) => d === "pgsql"))),
      ),
    )
  ) {
    parts.push(`import { sql } from "drizzle-orm";`);
    parts.push("");
  }

  if (needsInlineUuidV7) {
    parts.push(INLINE_UUID_V7_BLOCK);
    parts.push("");
  }

  if (needsIdImport && idColumn) {
    parts.push(`import { ${idColumn.name} } from ${JSON.stringify(idColumn.module)};`);
    parts.push("");
  }

  for (const dialect of dialects) {
    const symbols = needsImports(dialect, tableList, idColumn);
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
    if (resolved.mode === "prefix" || resolved.mode === "fixed") {
      parts.push(...emitPrefixMode(resolved, dialect, idColumn, exportPrefix));
    } else if (resolved.mode === "tableName") {
      parts.push(
        ...emitTableNameMode(resolved, dialect, idColumn, exportPrefix),
      );
    } else {
      parts.push(...emitStandalone(resolved, dialect, idColumn, exportPrefix));
    }
    parts.push("");
  }

  if (resolved.mode === "prefix" || resolved.mode === "fixed") {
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