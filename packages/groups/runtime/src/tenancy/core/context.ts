import { AsyncLocalStorage } from "node:async_hooks";

import { TenantMissingError } from "./errors.js";
import type { TenantKey } from "./keys.js";

const tenantContext = new AsyncLocalStorage<TenantKey>();

export function runWithTenant<T>(key: TenantKey, fn: () => T): T {
  return tenantContext.run(key, fn);
}

export function currentTenant(): TenantKey | null {
  return tenantContext.getStore() ?? null;
}

export function requireTenant(): TenantKey {
  const key = currentTenant();
  if (key == null) throw new TenantMissingError();
  return key;
}
