import type { BackseatStore } from "../../core/types.js";
import { createMemoryBackseatStore } from "../../testing/index.js";
import type { CredentialStore, RefreshTokenStore } from "@eristack/access/jwt-auth";
import { createBackseatCredentialStore } from "./credential-store.js";
import { createBackseatRefreshTokenStore } from "./refresh-token-store.js";

/**
 * @deprecated Moves to @eristack/backseat/modules/jwt-auth with the group migration (old path stays until then).
 */
export function createBackseatJwtAuthStores(options: {
  store?: BackseatStore;
} = {}): {
  backseatStore: BackseatStore;
  credentials: CredentialStore;
  refreshTokens: RefreshTokenStore;
} {
  const backseatStore = options.store ?? createMemoryBackseatStore();
  return {
    backseatStore,
    credentials: createBackseatCredentialStore(backseatStore),
    refreshTokens: createBackseatRefreshTokenStore(backseatStore),
  };
}

export {
  registerJwtAuthBackseat,
  createBackseatCredentialStore,
  createBackseatRefreshTokenStore,
  JWT_AUTH_COLLECTIONS,
} from "./register.js";
export type { RegisterJwtAuthBackseatOptions } from "./register.js";
