import {
  type CallHandler,
  type ExecutionContext,
  Inject,
  Injectable,
  type NestInterceptor,
} from "@nestjs/common";
import type { IdempotencyGuard } from "@eristack/runtime/idempotency";
import { IdempotencyInterceptor } from "@eristack/runtime/idempotency/nest";
import type { Observable } from "rxjs";
import { IDEMPOTENCY_GUARD } from "./tokens.js";

@Injectable()
export class AppIdempotencyInterceptor implements NestInterceptor {
  private readonly inner: IdempotencyInterceptor;

  constructor(@Inject(IDEMPOTENCY_GUARD) guard: IdempotencyGuard) {
    this.inner = new IdempotencyInterceptor({
      guard,
      scopeFromContext: (ctx) => {
        const req = ctx.switchToHttp().getRequest<{
          auth?: { subject?: string };
        }>();
        return {
          scope: `user:${req.auth?.subject ?? "anon"}:POST /documents`,
        };
      },
    });
  }

  intercept(context: ExecutionContext, next: CallHandler): Observable<unknown> {
    return this.inner.intercept(context, next);
  }
}
