export type PrismaFieldModifiers = {
  nullable?: boolean;
  /** Inner expression for `@default(...)`, e.g. `""` or `uuid()` */
  default?: string;
  id?: boolean;
  unique?: boolean;
};

export function formatPrismaFieldLine(
  prismaName: string,
  prismaType: string,
  sqlMap: string,
  modifiers?: PrismaFieldModifiers,
): string {
  const typeToken = modifiers?.nullable ? `${prismaType}?` : prismaType;
  const attrs: string[] = [];
  if (modifiers?.id) {
    attrs.push("@id");
  }
  if (modifiers?.unique) {
    attrs.push("@unique");
  }
  attrs.push(`@map("${sqlMap}")`);
  if (modifiers?.default !== undefined) {
    attrs.push(`@default(${modifiers.default})`);
  }
  return `${prismaName} ${typeToken} ${attrs.join(" ")}`;
}