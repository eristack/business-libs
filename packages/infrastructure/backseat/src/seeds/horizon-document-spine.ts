import type { Backseat } from "../core/types.js";

/** Pass `createJwtAuth()` result from `@eristack/access/jwt-auth` (optional peer). */
export type HorizonDocumentSpineJwt = {
  jwtAuth: unknown;
  basePath?: string;
  refreshTokenTransport?: "body" | "cookie";
};

export type RegisterHorizonDocumentSpineOptions = {
  /** App-owned `createPbac()` instance — register doc-transitions graphs before calling. */
  pbac: unknown;
  basePath?: {
    pbac?: string;
    epoch?: string;
    qups?: string;
  };
  jwt?: HorizonDocumentSpineJwt;
  /** App-specific data-grid routes and other mounts after core spine. */
  afterCore?: (api: Backseat) => void | Promise<void>;
};

export type HorizonDocumentSpineResult = {
  /** `registerEpochBackseat()` return from `@eristack/backseat/modules/epoch`. */
  epoch: unknown;
};

/**
 * Register the standard Horizon A document spine: pbac, epoch, qups, optional jwt.
 * App supplies PBAC (with doc-transitions graphs) and optional list routes in afterCore.
 */
export async function registerHorizonDocumentSpine(
  api: Backseat,
  options: RegisterHorizonDocumentSpineOptions,
): Promise<HorizonDocumentSpineResult> {
  const { registerPbacBackseat } = await import("../modules/pbac/index.js");
  const { registerEpochBackseat } = await import("../modules/epoch/index.js");
  const { registerQupsBackseat } = await import("../modules/qups/index.js");

  const paths = {
    pbac: options.basePath?.pbac ?? "/pbac",
    epoch: options.basePath?.epoch ?? "/epoch",
    qups: options.basePath?.qups ?? "/qups",
  };

  registerPbacBackseat(api, {
    basePath: paths.pbac,
    pbac: options.pbac as any,
  });
  const epoch = registerEpochBackseat(api, { basePath: paths.epoch });
  registerQupsBackseat(api, { basePath: paths.qups });

  if (options.jwt) {
    const { registerJwtAuthBackseat } = await import("../modules/jwt-auth/index.js");
    registerJwtAuthBackseat(api, {
      basePath: options.jwt.basePath ?? "/auth",
      jwtAuth: options.jwt.jwtAuth as any,
      refreshTokenTransport: options.jwt.refreshTokenTransport ?? "body",
    });
  }

  if (options.afterCore) {
    await options.afterCore(api);
  }

  return { epoch };
}



