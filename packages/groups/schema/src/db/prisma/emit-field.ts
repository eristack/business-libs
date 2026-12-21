import type { ColumnIR } from "../ir.js";
import type { PrismaProvider } from "./types.js";
import { columnUniqueMapName } from "./naming.js";

interface ScalarType {
  readonly base: string;
  readonly db?: string;
}

function prismaScalar(col: ColumnIR, provider: PrismaProvider): ScalarType {
  switch (col.kind) {
    case "id":
      return provider === "postgresql"
        ? { base: "String", db: "Uuid" }
        : { base: "String" };
    case "text":
      if (
        provider === "postgresql" &&
        col.varchar === true &&
        col.maxLength !== undefined
      ) {
        return { base: "String", db: `VarChar(${col.maxLength})` };
      }
      return { base: "String" };
    case "decimal":
      if (provider === "postgresql") {
        if (col.precision !== undefined && col.scale !== undefined) {
          return { base: "Decimal", db: `Decimal(${col.precision},${col.scale})` };
        }
        return { base: "Decimal", db: "Decimal" };
      }
      return { base: "String" };
    case "int":
      return { base: "Int" };
    case "bigint":
      return { base: "BigInt" };
    case "bool":
      return { base: "Boolean" };
    case "json":
      return provider === "postgresql"
        ? { base: "Json", db: "JsonB" }
        : { base: "Json" };
    case "timestamp": {
      if (provider === "postgresql") {
        return { base: "DateTime", db: "Timestamptz(6)" };
      }
      if (col.mode === "iso") {
        return { base: "String" };
      }
      return { base: "DateTime" };
    }
    default: {
      const _exhaustive: never = col.kind;
      return _exhaustive;
    }
  }
}

function formatDefault(col: ColumnIR): string | undefined {
  if (col.default === undefined) return undefined;
  const v = col.default;
  switch (col.kind) {
    case "bool":
      return `@default(${v === true ? "true" : "false"})`;
    case "int":
    case "bigint":
      return `@default(${String(v)})`;
    case "text":
    case "id":
    case "decimal":
      return `@default(${JSON.stringify(String(v))})`;
    case "timestamp":
      if (typeof v === "string") {
        return `@default(${JSON.stringify(v)})`;
      }
      return undefined;
    case "json":
      return `@default(${JSON.stringify(v)})`;
    default:
      return undefined;
  }
}

export function emitFieldLine(
  col: ColumnIR,
  tableName: string,
  provider: PrismaProvider,
  opts: {
    readonly singlePk: boolean;
    readonly inCompositeId: boolean;
  },
): string {
  const scalar = prismaScalar(col, provider);
  const typeStr = scalar.base + (col.nullable ? "?" : "");
  const attrs: string[] = [];

  if (opts.singlePk && col.primaryKey) {
    attrs.push("@id");
  }

  if (
    col.kind === "id" &&
    col.default === undefined &&
    opts.singlePk &&
    col.primaryKey
  ) {
    attrs.push("@default(uuid(7))");
  }

  if (col.unique && !col.primaryKey) {
    attrs.push(`@unique(map: "${columnUniqueMapName(tableName, col.sqlName)}")`);
  }

  const def = formatDefault(col);
  if (def) attrs.push(def);

  if (col.sqlName !== col.propertyName) {
    attrs.push(`@map("${col.sqlName}")`);
  }

  if (scalar.db !== undefined) {
    attrs.push(`@db.${scalar.db}`);
  }

  const attrStr = attrs.length > 0 ? ` ${attrs.join(" ")}` : "";
  return `  ${col.propertyName} ${typeStr}${attrStr}`;
}