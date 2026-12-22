import { Module, type DynamicModule } from "@nestjs/common";
import { createRbac, type Rbac } from "@eristack/access/rbac";
import { createDrizzleRbacStore } from "@eristack/access/rbac/drizzle";
import { RBAC } from "@eristack/access/rbac/nest";
import { appSchema, type AppDatabaseBoot } from "@{{project.name}}/db";
import { AppRbacGuard } from "./rbac.guard.js";
import { APP_DATABASE } from "./tokens.js";

@Module({})
export class AppRbacModule {
  static registerAsync(): DynamicModule {
    return {
      module: AppRbacModule,
      global: true,
      providers: [
        {
          provide: RBAC,
          inject: [APP_DATABASE],
          useFactory: async (boot: AppDatabaseBoot): Promise<Rbac> => {
            const rbac = createRbac({
              store: createDrizzleRbacStore({
                db: boot.db,
                tables: appSchema.rbac,
              }),
            });
            await rbac.definePermission({ name: "documents.read" });
            await rbac.definePermission({ name: "documents.write" });
            await rbac.defineRole({
              name: "documents.clerk",
              permissions: ["documents.read", "documents.write"],
            });
            return rbac;
          },
        },
        AppRbacGuard,
      ],
      exports: [RBAC, AppRbacGuard],
    };
  }
}
