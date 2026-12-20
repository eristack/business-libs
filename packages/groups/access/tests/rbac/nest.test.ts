import "reflect-metadata";
import {
  ExecutionContext,
  ForbiddenException,
  UnauthorizedException,
} from "@nestjs/common";
import { Reflector } from "@nestjs/core";
import { Test, type TestingModule } from "@nestjs/testing";
import { afterEach, describe, expect, it } from "vitest";
import { createRbac } from "../../src/rbac/index.js";
import {
  RBAC,
  RbacGuard,
  RbacModule,
  RequirePermission,
} from "../../src/rbac/nest/index.js";
import { createMemoryRbacStore } from "../../src/rbac/testing/index.js";

async function createRbacCore() {
  const rbac = createRbac({ store: createMemoryRbacStore() });
  await rbac.definePermission({ name: "orders.read" });
  await rbac.definePermission({ name: "orders.approve" });
  await rbac.defineRole({
    name: "clerk",
    permissions: ["orders.read"],
  });
  await rbac.assignRole({ subject: "user_1", role: "clerk" });
  return rbac;
}

function fakeContext(
  handler: object,
  cls: object,
  req: Record<string, unknown>,
): ExecutionContext {
  return {
    getHandler: () => handler,
    getClass: () => cls,
    switchToHttp: () => ({ getRequest: () => req }),
  } as ExecutionContext;
}

class RbacTestController {
  undecorated() {}
  allowed() {}
  denied() {}
}

const rbacProto = RbacTestController.prototype;
RequirePermission("orders.read")(
  rbacProto,
  "allowed",
  Object.getOwnPropertyDescriptor(rbacProto, "allowed")!,
);
RequirePermission("orders.approve")(
  rbacProto,
  "denied",
  Object.getOwnPropertyDescriptor(rbacProto, "denied")!,
);

describe("rbac nest", () => {
  let module: TestingModule;

  afterEach(async () => {
    if (module) await module.close();
  });

  it("records @Inject tokens on both constructor params (tsup strips design:paramtypes)", () => {
    const deps = Reflect.getMetadata("self:paramtypes", RbacGuard) as Array<{
      index: number;
      param: unknown;
    }>;
    const paramAt = (index: number) =>
      deps.find((d) => d.index === index)?.param;
    expect(paramAt(0)).toBe(Reflector);
    expect(paramAt(1)).toBe(RBAC);
  });

  it("wires RbacGuard via the module", async () => {
    const rbac = await createRbacCore();
    module = await Test.createTestingModule({
      imports: [RbacModule.forRoot({ rbac })],
    }).compile();
    const guard = module.get(RbacGuard);

    expect(
      await guard.canActivate(
        fakeContext(rbacProto.undecorated, RbacTestController, {}),
      ),
    ).toBe(true);

    await expect(
      guard.canActivate(fakeContext(rbacProto.denied, RbacTestController, {})),
    ).rejects.toBeInstanceOf(UnauthorizedException);

    expect(
      await guard.canActivate(
        fakeContext(rbacProto.allowed, RbacTestController, { subject: "user_1" }),
      ),
    ).toBe(true);

    await expect(
      guard.canActivate(
        fakeContext(rbacProto.denied, RbacTestController, { subject: "user_1" }),
      ),
    ).rejects.toBeInstanceOf(ForbiddenException);
  });
});