import type { BackseatStore } from "../../core/types.js";
import { createMemoryBackseatStore } from "../../testing/index.js";
import type { RbacStore } from "@eristack/access/rbac";
import { createBackseatRbacStore } from "./rbac-store.js";

/**
 * @deprecated Moves to @eristack/backseat/modules/rbac with the group migration (old path stays until then).
 */
export function createBackseatRbacStores(options: {
  store?: BackseatStore;
} = {}): {
  backseatStore: BackseatStore;
  rbac: RbacStore;
} {
  const backseatStore = options.store ?? createMemoryBackseatStore();
  return {
    backseatStore,
    rbac: createBackseatRbacStore(backseatStore),
  };
}

export {
  registerRbacBackseat,
  createBackseatRbacStore,
  RBAC_COLLECTIONS,
} from "./register.js";
export type { RegisterRbacBackseatOptions } from "./register.js";
