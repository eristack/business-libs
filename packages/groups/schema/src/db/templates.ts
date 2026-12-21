import { SchemaDefinitionErrorCode, schemaError } from "../core/errors.js";

const ALLOWED = new Set(["prefix", "table"]);

export function assertTemplatePlaceholders(value: string, path: string): void {
  const matches = value.matchAll(/\{([^}]+)\}/g);
  for (const match of matches) {
    const key = match[1] ?? "";
    if (!ALLOWED.has(key)) {
      schemaError(
        SchemaDefinitionErrorCode.INVALID_TEMPLATE_PLACEHOLDER,
        `Unknown template placeholder {${key}}; only {prefix} and {table} are allowed`,
        path,
      );
    }
  }
}

export function resolveTemplate(
  template: string,
  vars: { prefix?: string; table?: string },
): string {
  return template.replace(/\{([^}]+)\}/g, (_full, key: string) => {
    if (key === "prefix") {
      if (vars.prefix === undefined) {
        throw new Error(`Missing {prefix} value for template: ${template}`);
      }
      return vars.prefix;
    }
    if (key === "table") {
      if (vars.table === undefined) {
        throw new Error(`Missing {table} value for template: ${template}`);
      }
      return vars.table;
    }
    return `{${key}}`;
  });
}

export function hasTemplate(value: string): boolean {
  return value.includes("{");
}