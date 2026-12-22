import {
  createJwtAuthClient,
  createLocalStorageTokenStorage,
} from "@eristack/access/jwt-auth/client";

export function apiBaseUrl(): string {
  return window.location.origin;
}

export const authClient = createJwtAuthClient({
  baseUrl: apiBaseUrl,
  storage: createLocalStorageTokenStorage("erp.jwt"),
  credentials: "include",
});
