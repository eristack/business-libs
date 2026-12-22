import {
  createParamDecorator,
  type ExecutionContext,
} from "@nestjs/common";

import { TenantMissingError } from "../core/errors.js";
import type { TenantKey } from "../core/keys.js";

type TenantHttpRequest = {
  tenant?: TenantKey;
  tenantCtx?: unknown;
};

export const Tenant = createParamDecorator(
  (_data: unknown, ctx: ExecutionContext): TenantKey => {
    const req = ctx.switchToHttp().getRequest<TenantHttpRequest>();
    if (req.tenant == null) throw new TenantMissingError();
    return req.tenant;
  },
);

export const TenantCtx = createParamDecorator(
  (_data: unknown, ctx: ExecutionContext): unknown => {
    const req = ctx.switchToHttp().getRequest<TenantHttpRequest>();
    if (req.tenantCtx === undefined) throw new TenantMissingError();
    return req.tenantCtx;
  },
);
