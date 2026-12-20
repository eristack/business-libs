import { normalizeBasePath, registerRestLikeRoutes } from "@eristack/runtime/store/adapters";
import type { Backseat } from "../../core/types.js";
import { createEpoch } from "@eristack/runtime/epoch";
import type { Epoch, EpochConfig } from "@eristack/runtime/epoch";
import { createRestEpochActions } from "@eristack/runtime/epoch/rest";
import { createBackseatEpochStore } from "./epoch-store.js";
import { createEpochRestRoutes } from "./epoch-routes.js";

export type RegisterEpochBackseatOptions = Omit<EpochConfig, "store"> & {
  basePath?: string;
  epoch?: Epoch;
};

/**
 * @deprecated Moves to @eristack/backseat/modules/epoch with the group migration (old path stays until then).
 */
export function registerEpochBackseat(
  api: Backseat,
  options: RegisterEpochBackseatOptions = {},
): Epoch {
  const epoch =
    options.epoch ??
    createEpoch({
      store: createBackseatEpochStore(api.store),
      defaultIncrement: options.defaultIncrement,
    });
  const actions = createRestEpochActions({ epoch });
  const base = normalizeBasePath(options.basePath ?? "/epoch");

  registerRestLikeRoutes(api, createEpochRestRoutes(base, actions));

  api.registerAction("epoch.resolveCachePolicy", async ({ input }) => {
    const { scope, clientEpoch } = input as { scope: string; clientEpoch: number };
    return epoch.resolveCachePolicy(scope, clientEpoch);
  });

  return epoch;
}

export { createBackseatEpochStore } from "./epoch-store.js";
export { EPOCH_COLLECTIONS, counterDocId } from "./collections.js";

