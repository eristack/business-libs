import type { ColumnIR } from "../ir.js";
import type { DrizzleDialectId } from "./types.js";
import type { IdColumnImport } from "./types.js";

function jsonTsType(col: ColumnIR): string {
  return col.tsType ?? "unknown";
}

function emitDefault(value: ColumnIR["default"]): string {
  if (value === null) return ".default(null)";
  if (typeof value === "string") return `.default(${JSON.stringify(value)})`;
  if (typeof value === "number") return `.default(${value})`;
  if (typeof value === "boolean") return `.default(${value})`;
  return `.default(${JSON.stringify(value)})`;
}

function drizzleTimestampMode(mode: ColumnIR["mode"]): "date" | "string" {
  if (mode === "iso") return "string";
  if (mode === "date") return "date";
  if (mode === "epoch-ms") return "string";
  return "date";
}

const INLINE_ID_DEFAULT = `.$defaultFn(() => __eristackGenerateUuidV7())`;

export function emitColumnExpr(
  col: ColumnIR,
  dialect: DrizzleDialectId,
  idColumn: IdColumnImport | undefined,
  compositePrimaryKey: boolean,
  foreignKeyColumn = false,
): string {
  const sql = col.sqlName;
  let base: string;

  switch (col.kind) {
    case "id": {
      const sqlName = sql === "id" ? "id" : sql;
      const generated = foreignKeyColumn ? "" : INLINE_ID_DEFAULT;
      if (idColumn) {
        base = `${idColumn.name}("${dialect}", "${sqlName}")`;
      } else if (dialect === "pgsql") {
        base = `pgUuid("${sqlName}")${generated}`;
      } else if (dialect === "mysql") {
        base = `mysqlChar("${sqlName}", { length: 36 })${generated}`;
      } else {
        base = `sqliteText("${sqlName}")${generated}`;
      }
      break;
    }
    case "text":
      if (dialect === "pgsql") {
        base =
          col.varchar === true && col.maxLength !== undefined
            ? `pgVarchar("${sql}", { length: ${col.maxLength} })`
            : `pgText("${sql}")`;
      } else if (dialect === "mysql") {
        base =
          col.maxLength !== undefined
            ? `mysqlVarchar("${sql}", { length: ${col.maxLength} })`
            : `mysqlText("${sql}")`;
      } else {
        base = `sqliteText("${sql}")`;
      }
      break;
    case "decimal": {
      if (dialect === "pgsql") {
        base = `pgNumeric("${sql}", { mode: "string" })`;
      } else if (dialect === "mysql") {
        const precision = col.precision ?? 28;
        const scale = col.scale ?? 8;
        base = `mysqlDecimal("${sql}", { precision: ${precision}, scale: ${scale}, mode: "string" })`;
      } else {
        base = `sqliteText("${sql}")`;
      }
      break;
    }
    case "int":
      if (dialect === "pgsql") base = `pgInteger("${sql}")`;
      else if (dialect === "mysql") base = `mysqlInt("${sql}")`;
      else base = `sqliteInteger("${sql}")`;
      break;
    case "bigint":
      if (dialect === "pgsql") base = `pgBigint("${sql}", { mode: "bigint" })`;
      else if (dialect === "mysql") base = `mysqlBigint("${sql}", { mode: "bigint" })`;
      else base = `sqliteInteger("${sql}")`;
      break;
    case "bool":
      if (dialect === "pgsql") base = `pgBoolean("${sql}")`;
      else if (dialect === "mysql") base = `mysqlBoolean("${sql}")`;
      else base = `sqliteInteger("${sql}", { mode: "boolean" })`;
      break;
    case "timestamp": {
      const mode = drizzleTimestampMode(col.mode);
      if (dialect === "pgsql") {
        base = `pgTimestamp("${sql}", { withTimezone: true, mode: "${mode}" })`;
      } else if (dialect === "mysql") {
        if (mode === "date") {
          base = `mysqlDatetime("${sql}", { mode: "date" })`;
        } else {
          const fsp =
            col.mysqlFsp !== undefined
              ? `, fsp: ${col.mysqlFsp}`
              : col.nullable && col.propertyName === "updatedAt"
                ? ", fsp: 3"
                : "";
          base = `mysqlDatetime("${sql}", { mode: "string"${fsp} })`;
        }
      } else if (col.mode === "iso") {
        base = `sqliteText("${sql}")`;
      } else {
        base = `sqliteInteger("${sql}", { mode: "timestamp_ms" })`;
      }
      break;
    }
    case "json": {
      const ts = jsonTsType(col);
      if (dialect === "pgsql") base = `pgJsonb("${sql}").$type<${ts}>()`;
      else if (dialect === "mysql") base = `mysqlJson("${sql}").$type<${ts}>()`;
      else base = `sqliteText("${sql}", { mode: "json" }).$type<${ts}>()`;
      break;
    }
    default: {
      const _x: never = col.kind;
      throw new Error(`Unknown column kind: ${String(_x)}`);
    }
  }

  const parts: string[] = [base];
  if (!col.nullable) parts.push(".notNull()");
  if (col.default !== undefined) parts.push(emitDefault(col.default));
  if (col.unique && !col.primaryKey) parts.push(".unique()");
  if (col.primaryKey && !compositePrimaryKey) parts.push(".primaryKey()");

  return parts.join("");
}