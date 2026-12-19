import { createIndexedDbBackseatStore } from "../../../store/index.js";
import type { CredentialStore, RefreshTokenStore } from "@eristack/access/jwt-auth";
import { createBackseatCredentialStore } from "../credential-store.js";
import { createBackseatRefreshTokenStore } from "../refresh-token-store.js";

export type CreateIndexedDbJwtAuthStoresOptions = {
  dbName?: string;
};

/**
 * Browser default — IndexedDB-backed jwt-auth stores via Backseat.
 *
 * @deprecated Moves to @eristack/backseat/modules/jwt-auth/store with the group migration (old path stays until then).
 */
export function createIndexedDbJwtAuthStores(
  options: CreateIndexedDbJwtAuthStoresOptions = {},
): {
  backseatStore: ReturnType<typeof createIndexedDbBackseatStore>;
  credentials: CredentialStore;
  refreshTokens: RefreshTokenStore;
} {
  const backseatStore = createIndexedDbBackseatStore({
    dbName: options.dbName,
  });
  return {
    backseatStore,
    credentials: createBackseatCredentialStore(backseatStore),
    refreshTokens: createBackseatRefreshTokenStore(backseatStore),
  };
}

export {
  createBackseatCredentialStore,
  createBackseatRefreshTokenStore,
  JWT_AUTH_COLLECTIONS,
} from "../register.js";
