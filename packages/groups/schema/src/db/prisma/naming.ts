/** kebab-case / snake segments → PascalCase (jwt-auth → JwtAuth). */
export function pascalFromSegments(value: string): string {
  return value
    .split(/[-_]/)
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join("");
}

/** camelCase property key → PascalCase segment for default model suffix. */
export function pascalFromPropertyKey(key: string): string {
  return key.charAt(0).toUpperCase() + key.slice(1);
}

export function defaultModelName(
  modelPrefix: string,
  area: string,
  tableKey: string,
): string {
  return `${modelPrefix}${pascalFromSegments(area)}${pascalFromPropertyKey(tableKey)}`;
}

export function columnUniqueMapName(tableName: string, sqlName: string): string {
  return `${tableName}_${sqlName}_unique`;
}