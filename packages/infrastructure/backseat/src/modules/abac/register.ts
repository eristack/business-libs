import { registerMountedRoutes } from "@eristack/runtime/store/adapters";
import type { Backseat } from "../../core/types.js";
import { createAbac } from "@eristack/access/abac";
import type { Abac, AbacContext } from "@eristack/access/abac";
import { createAbacRoutes } from "./abac-routes.js";

export type RegisterAbacBackseatOptions = {
  basePath?: string;
  abac?: Abac;
};

/**
 * Register ABAC evaluate/authorize routes on Backseat. Policies remain code-registered.
 *
 * @deprecated Moves to @eristack/backseat/modules/abac with the group migration (old path stays until then).
 */
export function registerAbacBackseat(
  api: Backseat,
  options: RegisterAbacBackseatOptions = {},
): Abac {
  const abac = options.abac ?? createAbac();
  registerMountedRoutes(api, options.basePath ?? "/abac", createAbacRoutes(abac));

  api.registerAction("abac.evaluate", async ({ input }) => {
    const { policyId, ctx } = input as { policyId: string; ctx: AbacContext };
    return abac.evaluate(policyId, ctx);
  });

  return abac;
}

