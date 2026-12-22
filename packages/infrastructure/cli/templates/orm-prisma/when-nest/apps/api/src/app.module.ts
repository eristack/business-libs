import { Module } from "@nestjs/common";
import { APP_FILTER, APP_INTERCEPTOR } from "@nestjs/core";
import { createJwtAuth } from "@eristack/access/jwt-auth";
import {
  createPrismaCredentialStore,
  createPrismaRefreshTokenStore,
} from "@eristack/access/jwt-auth/prisma";
import { JwtAuthModule } from "@eristack/access/jwt-auth/nest";
import { createDocNumber } from "@eristack/business/doc-number";
import {
  createPrismaFormatStore,
  createPrismaSequenceStore,
} from "@eristack/business/doc-number/prisma";
import { DocNumberModule } from "@eristack/business/doc-number/nest";
import { LoggingInterceptor, LoggerModule } from "@eristack/runtime/logger/nest";
import { ConflictVersionError } from "@{{project.name}}/domain";
import { type AppDatabaseBoot } from "@{{project.name}}/db";
import { AuthRegisterController } from "./auth.controller.js";
import { CoreModule } from "./core.module.js";
import { DatabaseModule } from "./database.module.js";
import { createAppDomainErrorFilter } from "./domain-error.filter.js";
import { DocumentsController } from "./documents.controller.js";
import { requireEnv } from "./env.js";
import { AppHealthModule } from "./health.module.js";
import { IdempotencyModule } from "./idempotency.module.js";
import { AppRbacModule } from "./rbac.module.js";
import { APP_DATABASE } from "./tokens.js";
// @eristack:imports

const DomainErrorFilter = createAppDomainErrorFilter({
  map: (error) => {
    if (error instanceof ConflictVersionError) {
      return {
        status: 409,
        code: "CONFLICT_VERSION",
        message: error.message,
      };
    }
    return null;
  },
});

@Module({
  imports: [
    LoggerModule.forRoot({ createOptions: { name: "api" } }),
    DatabaseModule.registerAsync(),
    AppHealthModule.registerAsync(),
    AppRbacModule.registerAsync(),
    IdempotencyModule.registerAsync(),
    CoreModule.registerAsync(),
    JwtAuthModule.registerAsync({
      inject: [APP_DATABASE],
      useFactory: (boot: AppDatabaseBoot) => ({
        jwtAuth: createJwtAuth({
          accessSecret: requireEnv("JWT_ACCESS_SECRET"),
          store: createPrismaRefreshTokenStore(boot.prisma as never),
          credentials: createPrismaCredentialStore(boot.prisma as never),
          accessTokenTtl: "15m",
          refreshTokenTtl: "30d",
        }),
        refreshTokenTransport: "body",
      }),
    }),
    // @eristack:nest-imports
    DocNumberModule.registerAsync({
      inject: [APP_DATABASE],
      useFactory: (boot: AppDatabaseBoot) => ({
        docNumber: createDocNumber({
          formats: createPrismaFormatStore(boot.prisma as never),
          sequences: createPrismaSequenceStore(boot.prisma as never),
        }),
      }),
    }),
  ],
  controllers: [
    AuthRegisterController,
    DocumentsController,
    // @eristack:nest-controllers
  ],
  providers: [
    { provide: APP_INTERCEPTOR, useClass: LoggingInterceptor },
    { provide: APP_FILTER, useClass: DomainErrorFilter },
  ],
})
export class AppModule {}
