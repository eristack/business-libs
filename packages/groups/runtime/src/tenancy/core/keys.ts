import { TenantKeyError } from "./errors.js";

export type TenantKey = string & { readonly __brand: "TenantKey" };

export const DEFAULT_RESERVED_TENANT_LABELS: readonly string[] = [
  "admin",
  "www",
  "api",
  "app",
];

const TENANT_KEY_PATTERN = /^[a-z][a-z0-9-]{1,30}$/;

export function parseTenantKey(
  raw: string,
  opts?: { reserved?: string[] },
): TenantKey {
  const reserved = opts?.reserved ?? DEFAULT_RESERVED_TENANT_LABELS;
  if (
    !TENANT_KEY_PATTERN.test(raw) ||
    raw.includes("--") ||
    raw.endsWith("-") ||
    reserved.includes(raw)
  ) {
    throw new TenantKeyError(raw);
  }
  return raw as TenantKey;
}
