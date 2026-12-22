import {
  type CallHandler,
  type ExecutionContext,
  Injectable,
  type NestInterceptor,
} from "@nestjs/common";
import { IdempotencyInterceptor } from "@eristack/runtime/idempotency/nest";
import type { Request } from "express";
import type { Observable } from "rxjs";
import { tenantOf } from "./tenant-context.js";

@Injectable()
export class AppIdempotencyInterceptor implements NestInterceptor {
  intercept(context: ExecutionContext, next: CallHandler): Observable<unknown> {
    const req = context.switchToHttp().getRequest<
      Request & { auth?: { subject?: string } }
    >();
    const inner = new IdempotencyInterceptor({
      guard: tenantOf(req).idempotencyGuard,
      scopeFromContext: () => ({
        scope: `user:${req.auth?.subject ?? "anon"}:POST /documents`,
      }),
    });
    return inner.intercept(context, next);
  }
}
