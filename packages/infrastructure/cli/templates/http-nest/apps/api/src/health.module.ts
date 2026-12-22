import { Controller, Get, Inject, Module, type DynamicModule } from "@nestjs/common";
import {
  aggregateStatus,
  createHealthRegistry,
  type HealthRegistry,
} from "@eristack/runtime/health";
import {
  HEALTH_REGISTRY,
  HealthController,
} from "@eristack/runtime/health/nest";
import { appSchema, type AppDatabaseBoot } from "@{{project.name}}/db";
import { APP_DATABASE } from "./tokens.js";

@Controller()
export class HealthAliasController {
  constructor(@Inject(HEALTH_REGISTRY) private readonly registry: HealthRegistry) {}

  @Get("health/live")
  async live() {
    return this.registry.runLiveness();
  }

  @Get("health/ready")
  async ready() {
    const body = await this.registry.runReadiness();
    return { ...body, httpStatus: aggregateStatus(body) };
  }
}

@Module({})
export class AppHealthModule {
  static registerAsync(): DynamicModule {
    return {
      module: AppHealthModule,
      controllers: [HealthController, HealthAliasController],
      providers: [
        {
          provide: HEALTH_REGISTRY,
          inject: [APP_DATABASE],
          useFactory: (boot: AppDatabaseBoot): HealthRegistry => {
            const registry = createHealthRegistry();
            registry.registerCheck("database", async () => {
              try {
                await boot.db.select().from(appSchema.users).limit(1);
                return { status: "up" as const };
              } catch (error) {
                return {
                  status: "down" as const,
                  message:
                    error instanceof Error ? error.message : "Database unreachable",
                };
              }
            });
            return registry;
          },
        },
      ],
      exports: [HEALTH_REGISTRY],
    };
  }
}
