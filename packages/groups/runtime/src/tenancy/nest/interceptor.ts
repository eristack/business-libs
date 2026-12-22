import {
  type CallHandler,
  type ExecutionContext,
  Inject,
  Injectable,
  type NestInterceptor,
} from "@nestjs/common";
import { from, Observable, switchMap, type Subscription } from "rxjs";

import { runWithTenant } from "../core/context.js";
import { TenantMissingError } from "../core/errors.js";
import type { TenantKey } from "../core/keys.js";
import type { TenantRequestLike } from "../core/sources.js";
import { TENANCY_OPTIONS, type TenancyModuleOptions } from "./options.js";

type TenantHttpRequest = {
  headers: Record<string, string | string[] | undefined>;
  tenant?: TenantKey;
  tenantCtx?: unknown;
};

function hostHeader(
  headers: TenantHttpRequest["headers"] | undefined,
): string | undefined {
  const raw = headers?.host;
  if (Array.isArray(raw)) return raw[0];
  return raw;
}

@Injectable()
export class TenancyInterceptor implements NestInterceptor {
  constructor(
    @Inject(TENANCY_OPTIONS)
    private readonly options: TenancyModuleOptions,
  ) {}

  intercept(context: ExecutionContext, next: CallHandler): Observable<unknown> {
    if (context.getType() !== "http") {
      return next.handle();
    }

    const req = context.switchToHttp().getRequest<TenantHttpRequest>();
    return from(this.bindTenant(req)).pipe(
      switchMap((key) => {
        if (key == null) return next.handle();
        return new Observable((subscriber) => {
          const subscription: Subscription = runWithTenant(key, () =>
            next.handle().subscribe(subscriber),
          );
          return () => {
            subscription.unsubscribe();
          };
        });
      }),
    );
  }

  private async bindTenant(
    req: TenantHttpRequest,
  ): Promise<TenantKey | null> {
    const headers = req.headers ?? {};
    const key = await this.options.resolver.resolve({
      host: hostHeader(headers),
      headers: headers as TenantRequestLike["headers"],
    });
    if (key == null) {
      if (this.options.optional === true) return null;
      throw new TenantMissingError();
    }
    req.tenant = key;
    req.tenantCtx = await this.options.runtime.get(key);
    return key;
  }
}
