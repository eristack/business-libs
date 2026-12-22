import { Module, type DynamicModule } from "@nestjs/common";
import { bootAppDatabase, type AppDatabaseBoot } from "@{{project.name}}/db";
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
          useFactory: async (): Promise<AppDatabaseBoot> => bootAppDatabase(),
        },
      ],
      exports: [APP_DATABASE],
    };
  }
}
