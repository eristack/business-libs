import type { DynamicModule, Provider } from "@nestjs/common";

import { TenantExceptionFilter } from "./filter.js";
import { TenancyInterceptor } from "./interceptor.js";
import { TENANCY_OPTIONS, type TenancyModuleOptions } from "./options.js";

export class TenancyModule {
  static forRoot<Ctx>(options: TenancyModuleOptions<Ctx>): DynamicModule {
    const providers: Provider[] = [
      { provide: TENANCY_OPTIONS, useValue: options },
      TenancyInterceptor,
      TenantExceptionFilter,
    ];
    return {
      module: TenancyModule,
      global: false,
      providers,
      exports: [TenancyInterceptor, TenantExceptionFilter, TENANCY_OPTIONS],
    };
  }
}
