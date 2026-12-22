import { Module, type DynamicModule } from "@nestjs/common";
import { createIdempotencyGuard } from "@eristack/runtime/idempotency";
import { AppIdempotencyInterceptor } from "./idempotency.interceptor.js";
import { IDEMPOTENCY_GUARD } from "./tokens.js";

@Module({})
export class IdempotencyModule {
  static registerAsync(): DynamicModule {
    return {
      module: IdempotencyModule,
      global: true,
      providers: [
        {
          provide: IDEMPOTENCY_GUARD,
          useFactory: () =>
            createIdempotencyGuard({
              store: {
                async claim() {
                  throw new Error("Use the tenant idempotency guard");
                },
                async complete() {},
                async fail() {},
                async get() {
                  return null;
                },
              },
              defaultLeaseMs: 60_000,
            }),
        },
        AppIdempotencyInterceptor,
      ],
      exports: [IDEMPOTENCY_GUARD, AppIdempotencyInterceptor],
    };
  }
}
