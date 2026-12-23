// What each guard answers when it says no. Verified in the generated API and the packages.
import type { GuardKind } from "./routes.ts";

export type GuardFact = {
  status: number;
  code: string;
  /** Tenant and idempotency errors put the code in `error`, not `error.code`. */
  flat?: boolean;
};

export const GUARD_FACTS: Record<GuardKind, GuardFact> = {
  "rate-limit": { code: "RATE_LIMITED", status: 429 },
  tenant: { code: "TENANT_MISSING", flat: true, status: 400 },
  operator: { code: "UNAUTHORIZED", status: 401 },
  signature: { code: "WEBHOOK_VERIFICATION_FAILED", status: 401 },
  "sign-in": { code: "MISSING_ACCESS_TOKEN", status: 401 },
  "api-key": { code: "UNAUTHENTICATED", status: 401 },
  permission: { code: "FORBIDDEN", status: 403 },
  abac: { code: "POLICY_DENIED", status: 409 },
  idempotency: { code: "IDEMPOTENCY_REQUEST_MISMATCH", flat: true, status: 409 },
};

/** Columns of `tenancy_tenants` in the public schema. From the tenancy registry. */
export const TENANCY_REGISTRY_COLUMNS = [
  "key",
  "name",
  "status",
  "created_at",
  "updated_at",
  "meta_json",
] as const;

/** Postgres schema prefix from `pgSchemaPerTenant`. Hyphens in the key become underscores. */
export const TENANT_SCHEMA_PREFIX = "t_";

export const EXAMPLE_COMPANIES = ["acme", "beta"] as const;
