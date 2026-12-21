const SNAKE_CASE = /^[a-z][a-z0-9_]*$/;

export function isSnakeCase(name: string): boolean {
  return SNAKE_CASE.test(name);
}

/** camelCase / PascalCase → snake_case */
export function propertyToSqlName(propertyKey: string): string {
  return propertyKey
    .replace(/([A-Z])/g, "_$1")
    .replace(/__/g, "_")
    .toLowerCase();
}