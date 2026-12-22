import {
  createJwtAuthClient,
  createLocalStorageTokenStorage,
} from "@eristack/access/jwt-auth/client";

export function apiBaseUrl(): string {
  return window.location.origin;
}

/** Resolve `fetch` at call time so the Backseat shim can replace `window.fetch` after this module loads. */
const liveFetch: typeof fetch = (input, init) => globalThis.fetch(input, init);

export const authClient = createJwtAuthClient({
  baseUrl: apiBaseUrl,
  storage: createLocalStorageTokenStorage("erp.jwt"),
  credentials: "include",
  fetch: liveFetch,
});
