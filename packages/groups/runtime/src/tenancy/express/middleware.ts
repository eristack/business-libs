import type { Request, RequestHandler } from "express";

import { runWithTenant } from "../core/context.js";
import { TenantMissingError } from "../core/errors.js";
import type { TenantKey } from "../core/keys.js";
import type { TenantRuntime } from "../core/runtime.js";
import {
  createTenantResolver,
  type TenantRequestLike,
} from "../core/sources.js";

export type TenantRequest<Ctx> = Request & {
  tenant?: TenantKey;
  tenantCtx?: Ctx;
};

export type TenancyMiddlewareOptions<Ctx> = {
  resolver: ReturnType<typeof createTenantResolver>;
  runtime: TenantRuntime<Ctx>;
  optional?: boolean;
};

function hostHeader(req: Request): string | undefined {
  const raw = req.headers.host;
  if (Array.isArray(raw)) return raw[0];
  return raw;
}

function requestLike(req: Request): TenantRequestLike {
  return {
    host: hostHeader(req),
    headers: req.headers as TenantRequestLike["headers"],
  };
}

export function tenancyMiddleware<Ctx>(
  opts: TenancyMiddlewareOptions<Ctx>,
): RequestHandler {
  const optional = opts.optional === true;

  return (req, _res, next) => {
    void (async () => {
      try {
        const key = await opts.resolver.resolve(requestLike(req));
        if (key == null) {
          if (optional) {
            next();
            return;
          }
          next(new TenantMissingError());
          return;
        }

        const ctx = await opts.runtime.get(key);
        const tenantReq = req as TenantRequest<Ctx>;
        tenantReq.tenant = key;
        tenantReq.tenantCtx = ctx;
        runWithTenant(key, () => {
          next();
        });
      } catch (err) {
        next(err);
      }
    })();
  };
}

export function tenantCtx<Ctx>(req: Request): Ctx {
  const tenantReq = req as TenantRequest<Ctx>;
  if (tenantReq.tenantCtx === undefined) {
    throw new TenantMissingError();
  }
  return tenantReq.tenantCtx;
}
