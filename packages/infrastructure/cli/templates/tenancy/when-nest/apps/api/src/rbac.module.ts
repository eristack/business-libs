import { Module, type DynamicModule } from "@nestjs/common";
import { createRbac, type Rbac, type RbacStore } from "@eristack/access/rbac";
import { RBAC } from "@eristack/access/rbac/nest";
import { AppRbacGuard } from "./rbac.guard.js";

const unusedStore: RbacStore = {
  async listPermissions() {
    return [];
  },
  async upsertPermission() {},
  async listRoles() {
    return [];
  },
  async upsertRole() {},
  async deleteRole() {},
  async getRole() {
    return null;
  },
  async listSubjectRoles() {
    return [];
  },
  async assignRole() {},
  async revokeRole() {},
  async listSubjectPermissions() {
    return [];
  },
  async grantPermission() {},
  async revokePermission() {},
};

@Module({})
export class AppRbacModule {
  static registerAsync(): DynamicModule {
    return {
      module: AppRbacModule,
      global: true,
      providers: [
        {
          provide: RBAC,
          useFactory: (): Rbac => createRbac({ store: unusedStore }),
        },
        AppRbacGuard,
      ],
      exports: [RBAC, AppRbacGuard],
    };
  }
}
