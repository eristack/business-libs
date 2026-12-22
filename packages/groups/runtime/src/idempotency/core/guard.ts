import { currentTenant } from "../../tenancy/core/context.js";
import { hashIdempotencyRequest } from "./request-hash.js";
import { runScopedIdempotency } from "./guard-scoped.js";
import type {
  IdempotencyGuard,
  IdempotencyGuardOptions,
  IdempotencyScope,
} from "./types.js";

function scopeWithAmbientTenant(scope: IdempotencyScope): IdempotencyScope {
  if (scope.tenantId !== undefined) return scope;
  const tenantId = currentTenant() ?? undefined;
  if (tenantId === undefined) return scope;
  return { ...scope, tenantId };
}

export function createIdempotencyGuard(
  storeOrOptions: IdempotencyGuardOptions["store"] | IdempotencyGuardOptions,
): IdempotencyGuard {
  const options: IdempotencyGuardOptions =
    "get" in storeOrOptions
      ? { store: storeOrOptions }
      : storeOrOptions;

  return {
    async run<T>(key: string, fn: () => Promise<T>): Promise<T> {
      const requestHash = await hashIdempotencyRequest(null);
      return runScopedIdempotency({
        ...options,
        scope: scopeWithAmbientTenant({ scope: "default" }),
        key,
        requestHash,
        fn,
      });
    },
    runScoped(input) {
      return runScopedIdempotency({
        ...options,
        ...input,
        scope: scopeWithAmbientTenant(input.scope),
      });
    },
  };
}
