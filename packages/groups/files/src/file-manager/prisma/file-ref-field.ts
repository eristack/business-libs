import { parseFileRef, serializeFileRef, type FileRef } from "../core/file-ref.js";

export type PrismaFieldModifiers = {
  nullable?: boolean;
  default?: string;
  id?: boolean;
  unique?: boolean;
};

function formatPrismaFieldLine(
  prismaName: string,
  prismaType: string,
  sqlMap: string,
  modifiers?: PrismaFieldModifiers,
): string {
  const typeToken = modifiers?.nullable ? `${prismaType}?` : prismaType;
  const attrs: string[] = [];
  if (modifiers?.id) attrs.push("@id");
  if (modifiers?.unique) attrs.push("@unique");
  attrs.push(`@map("${sqlMap}")`);
  if (modifiers?.default !== undefined) attrs.push(`@default(${modifiers.default})`);
  return `${prismaName} ${typeToken} ${attrs.join(" ")}`;
}

export type FileRefPrismaFieldOptions = PrismaFieldModifiers & {
  /** Prisma field name (camelCase). Default: `refJson`. */
  property?: string;
  /** SQL column name. Default: `ref_json`. */
  sql?: string;
};

/** One schema field line for a canonical FileRef JSON string column. */
export function fileRefFieldLine(options?: FileRefPrismaFieldOptions): string {
  const property = options?.property ?? "refJson";
  const sql = options?.sql ?? "ref_json";
  const { property: _p, sql: _s, ...modifiers } = options ?? {};
  return formatPrismaFieldLine(property, "String", sql, modifiers);
}

/** Map Prisma string column ↔ canonical FileRef JSON (same semantics as Drizzle helpers). */
export function fileRefPrismaHelpers() {
  return {
    toDriver(value: FileRef | null): string | null {
      if (value === null) return null;
      return serializeFileRef(value);
    },
    fromDriver(value: string | null): FileRef | null {
      if (value === null || value === "") return null;
      return parseFileRef(value);
    },
  };
}