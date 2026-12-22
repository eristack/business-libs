import { Module, type DynamicModule } from "@nestjs/common";
import { createDocumentPbac } from "@{{project.name}}/domain";
import { APP_PBAC } from "./tokens.js";

@Module({})
export class CoreModule {
  static registerAsync(): DynamicModule {
    return {
      module: CoreModule,
      global: true,
      providers: [
        {
          provide: APP_PBAC,
          useFactory: () => createDocumentPbac(),
        },
      ],
      exports: [APP_PBAC],
    };
  }
}
