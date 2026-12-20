import { createIndexedDbBackseatStore } from "../../../store/index.js";
import type { RbacStore } from "@eristack/access/rbac";
import { createBackseatRbacStore } from "../rbac-store.js";

export type CreateIndexedDbRbacStoresOptions = {
  dbName?: string;
};

/**
 * @deprecated Moves to @eristack/backseat/modules/rbac/store with the group migration (old path stays until then).
 */
export function createIndexedDbRbacStores(
  options: CreateIndexedDbRbacStoresOptions = {},
): {
  backseatStore: ReturnType<typeof createIndexedDbBackseatStore>;
  rbac: RbacStore;
} {
  const backseatStore = createIndexedDbBackseatStore({
    dbName: options.dbName,
  });
  return {
    backseatStore,
    rbac: createBackseatRbacStore(backseatStore),
  };
}

export { createBackseatRbacStore, RBAC_COLLECTIONS } from "../register.js";
