/**
 * Optional peer `/backseat` entrypoints are loaded at runtime via dynamic `import()`.
 * Stub types so `tsc --noEmit` does not require every spine package in node_modules (CI).
 * Apps with the peers installed resolve the real types from those packages.
 */
import type { Backseat } from "../core/types.js";

declare module "@eristack/pbac/backseat" {
  export function registerPbacBackseat(
    api: Backseat,
    options: { basePath: string; pbac: unknown },
  ): void;
}

declare module "@eristack/epoch/backseat" {
  export function registerEpochBackseat(
    api: Backseat,
    options: { basePath: string },
  ): unknown;
}

declare module "@eristack/qups/backseat" {
  export function registerQupsBackseat(
    api: Backseat,
    options: { basePath: string },
  ): void;
}

declare module "@eristack/jwt-auth/backseat" {
  export function registerJwtAuthBackseat(
    api: Backseat,
    options: {
      basePath: string;
      jwtAuth: unknown;
      refreshTokenTransport?: "body" | "cookie";
    },
  ): void;
}