import { Inject, Injectable, Module, type DynamicModule } from "@nestjs/common";
import { createEpoch, type Epoch } from "@eristack/runtime/epoch";
import { createPrismaEpochStore } from "@eristack/runtime/epoch/prisma";
import { createOutbox, type Outbox } from "@eristack/runtime/outbox";
import { createPrismaOutboxStore } from "@eristack/runtime/outbox/prisma";
import { createDocumentPbac } from "@{{project.name}}/domain";
import { type AppDatabaseBoot } from "@{{project.name}}/db";
import { APP_DATABASE, APP_EPOCH, APP_OUTBOX, APP_PBAC } from "./tokens.js";

@Injectable()
export class CoreTokens {
  constructor(
    @Inject(APP_EPOCH) readonly epoch: Epoch,
    @Inject(APP_OUTBOX) readonly outbox: Outbox,
  ) {}
}

@Module({})
export class CoreModule {
  static registerAsync(): DynamicModule {
    return {
      module: CoreModule,
      global: true,
      providers: [
        {
          provide: APP_EPOCH,
          inject: [APP_DATABASE],
          useFactory: (boot: AppDatabaseBoot) =>
            createEpoch({
              store: createPrismaEpochStore(boot.prisma as never, { provider: boot.dialect }),
            }),
        },
        {
          provide: APP_OUTBOX,
          inject: [APP_DATABASE],
          useFactory: (boot: AppDatabaseBoot) =>
            createOutbox(
              createPrismaOutboxStore(boot.prisma as never, { provider: boot.dialect }),
            ),
        },
        {
          provide: APP_PBAC,
          useFactory: () => createDocumentPbac(),
        },
        CoreTokens,
      ],
      exports: [APP_EPOCH, APP_OUTBOX, APP_PBAC, CoreTokens],
    };
  }
}
