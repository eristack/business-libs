import type { TenantRuntime } from "../core/runtime.js";
import type { createTenantResolver } from "../core/sources.js";

export const TENANCY_OPTIONS: unique symbol = Symbol("ERISTACK_TENANCY_OPTIONS");

export type TenancyModuleOptions<Ctx = unknown> = {
  resolver: ReturnType<typeof createTenantResolver>;
  runtime: TenantRuntime<Ctx>;
  optional?: boolean;
};
