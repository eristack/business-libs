import { registerMountedRoutes } from "@eristack/runtime/store/adapters";
import type { Backseat } from "../../core/types.js";
import { createRbac } from "@eristack/access/rbac";
import type { PermissionName, Rbac, RbacConfig } from "@eristack/access/rbac";
import { createBackseatRbacStore } from "./rbac-store.js";
import { createRbacRoutes } from "./rbac-routes.js";

export type RegisterRbacBackseatOptions = Omit<RbacConfig, "store"> & {
  basePath?: string;
  rbac?: Rbac;
};

/**
 * @deprecated Moves to @eristack/backseat/modules/rbac with the group migration (old path stays until then).
 */
export function registerRbacBackseat(
  api: Backseat,
  options: RegisterRbacBackseatOptions = {},
): Rbac {
  const rbac =
    options.rbac ??
    createRbac({
      store: createBackseatRbacStore(api.store),
      unknownPermissionDenied: options.unknownPermissionDenied,
    });

  registerMountedRoutes(api, options.basePath ?? "/rbac", createRbacRoutes(rbac));

  api.registerAction("rbac.can", async ({ input }) => {
    const { subject, permission } = input as {
      subject: string;
      permission: PermissionName;
    };
    return { allowed: await rbac.can(subject, permission) };
  });

  return rbac;
}

export { createBackseatRbacStore } from "./rbac-store.js";
export { RBAC_COLLECTIONS } from "./collections.js";

