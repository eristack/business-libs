import { Module, type DynamicModule } from "@nestjs/common";
import { bootTenancy, type TenancyBoot } from "@{{project.name}}/db";
import { APP_DATABASE } from "./tokens.js";

@Module({})
export class DatabaseModule {
  static registerAsync(): DynamicModule {
    return {
      module: DatabaseModule,
      global: true,
      providers: [
        {
          provide: APP_DATABASE,
          useFactory: async (): Promise<TenancyBoot> => bootTenancy(),
        },
      ],
      exports: [APP_DATABASE],
    };
  }
}
