import { Module, type DynamicModule } from "@nestjs/common";
import { createIdempotencyGuard } from "@eristack/runtime/idempotency";
import { createPrismaIdempotencyStore } from "@eristack/runtime/idempotency/prisma";
import { type AppDatabaseBoot } from "@{{project.name}}/db";
import { AppIdempotencyInterceptor } from "./idempotency.interceptor.js";
import { APP_DATABASE, IDEMPOTENCY_GUARD } from "./tokens.js";

@Module({})
export class IdempotencyModule {
  static registerAsync(): DynamicModule {
    return {
      module: IdempotencyModule,
      global: true,
      providers: [
        {
          provide: IDEMPOTENCY_GUARD,
          inject: [APP_DATABASE],
          useFactory: (boot: AppDatabaseBoot) =>
            createIdempotencyGuard({
              store: createPrismaIdempotencyStore(boot.prisma as never, { provider: boot.dialect }),
              defaultLeaseMs: 60_000,
            }),
        },
        AppIdempotencyInterceptor,
      ],
      exports: [IDEMPOTENCY_GUARD, AppIdempotencyInterceptor],
    };
  }
}
