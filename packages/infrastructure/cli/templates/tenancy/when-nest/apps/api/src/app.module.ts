import { Module } from "@nestjs/common";
import { APP_FILTER, APP_INTERCEPTOR } from "@nestjs/core";
import { LoggingInterceptor, LoggerModule } from "@eristack/runtime/logger/nest";
import { ConflictVersionError } from "@{{project.name}}/domain";
import { AuthRegisterController } from "./auth.controller.js";
import { CoreModule } from "./core.module.js";
import { DatabaseModule } from "./database.module.js";
import { createAppDomainErrorFilter } from "./domain-error.filter.js";
import { DocumentsController } from "./documents.controller.js";
import { AppHealthModule } from "./health.module.js";
import { IdempotencyModule } from "./idempotency.module.js";
import { AppRbacModule } from "./rbac.module.js";
import { TenantsController } from "./tenants.controller.js";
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
    // @eristack:nest-imports
  ],
  controllers: [
    AuthRegisterController,
    DocumentsController,
    TenantsController,
    // @eristack:nest-controllers
  ],
  providers: [
    { provide: APP_INTERCEPTOR, useClass: LoggingInterceptor },
    { provide: APP_FILTER, useClass: DomainErrorFilter },
  ],
})
export class AppModule {}
