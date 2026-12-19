import { registerMountedRoutes } from "@eristack/runtime/store/adapters";
import type { Backseat } from "../../core/types.js";
import { createPbac } from "@eristack/access/pbac";
import type { Pbac, PbacInput } from "@eristack/access/pbac";
import { createPbacRoutes } from "./pbac-routes.js";

export type RegisterPbacBackseatOptions = {
  basePath?: string;
  pbac?: Pbac;
};

/**
 * Register PBAC check/authorize routes on Backseat. Policies remain code-registered.
 *
 * @deprecated Moves to @eristack/backseat/modules/pbac with the group migration (old path stays until then).
 */
export function registerPbacBackseat(
  api: Backseat,
  options: RegisterPbacBackseatOptions = {},
): Pbac {
  const pbac = options.pbac ?? createPbac();
  registerMountedRoutes(api, options.basePath ?? "/pbac", createPbacRoutes(pbac));

  api.registerAction("pbac.check", async ({ input }) => {
    const { policyId, document } = input as {
      policyId: string;
      document: PbacInput;
    };
    return pbac.check(policyId, document);
  });

  return pbac;
}

