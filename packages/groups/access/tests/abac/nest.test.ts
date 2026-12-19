import "reflect-metadata";
import {
  ConflictException,
  ExecutionContext,
  ForbiddenException,
} from "@nestjs/common";
import { Reflector } from "@nestjs/core";
import { Test, type TestingModule } from "@nestjs/testing";
import { afterEach, describe, expect, it } from "vitest";
import { attrs, createAbac } from "../../src/abac/index.js";
import {
  ABAC,
  AbacContextFactory,
  AbacGuard,
  AbacModule,
  RequirePolicy,
} from "../../src/abac/nest/index.js";

function createAbacCore() {
  const abac = createAbac();
  abac.registerPolicy({
    id: "goods-receipt.book-value-limit",
    evaluate: attrs.subjectLimitAtLeastResource({
      subjectPath: "subject.attrs.maxBookValueMinor",
      resourcePath: "resource.attrs.bookValueMinor",
    }),
  });
  return abac;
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

class AbacTestController {
  undecorated() {}
  allowed() {}
  denied() {}
  missingFactory() {}
}

const abacProto = AbacTestController.prototype;
const abacFactory = AbacContextFactory(
  (req: { abacContext?: unknown }) => req.abacContext!,
);
for (const key of ["allowed", "denied"] as const) {
  RequirePolicy("goods-receipt.book-value-limit")(
    abacProto,
    key,
    Object.getOwnPropertyDescriptor(abacProto, key)!,
  );
  abacFactory(abacProto, key, Object.getOwnPropertyDescriptor(abacProto, key)!);
}
RequirePolicy("goods-receipt.book-value-limit")(
  abacProto,
  "missingFactory",
  Object.getOwnPropertyDescriptor(abacProto, "missingFactory")!,
);

describe("abac nest", () => {
  let module: TestingModule;

  afterEach(async () => {
    if (module) await module.close();
  });

  it("records @Inject tokens on both constructor params (tsup strips design:paramtypes)", () => {
    const deps = Reflect.getMetadata("self:paramtypes", AbacGuard) as Array<{
      index: number;
      param: unknown;
    }>;
    const paramAt = (index: number) =>
      deps.find((d) => d.index === index)?.param;
    expect(paramAt(0)).toBe(Reflector);
    expect(paramAt(1)).toBe(ABAC);
  });

  it("wires AbacGuard via the module", async () => {
    const abac = createAbacCore();
    module = await Test.createTestingModule({
      imports: [AbacModule.forRoot({ abac })],
    }).compile();
    const guard = module.get(AbacGuard);

    expect(
      await guard.canActivate(
        fakeContext(abacProto.undecorated, AbacTestController, {}),
      ),
    ).toBe(true);

    const allowedCtx = {
      subject: { id: "user_1", attrs: { maxBookValueMinor: 5_000_000 } },
      resource: {
        type: "goods-receipt",
        attrs: { bookValueMinor: 1_000_000 },
      },
      action: "create",
    };
    expect(
      await guard.canActivate(
        fakeContext(abacProto.allowed, AbacTestController, {
          abacContext: allowedCtx,
        }),
      ),
    ).toBe(true);

    const deniedCtx = {
      subject: { id: "user_1", attrs: { maxBookValueMinor: 1 } },
      resource: { attrs: { bookValueMinor: 2 } },
      action: "create",
    };
    try {
      await guard.canActivate(
        fakeContext(abacProto.denied, AbacTestController, {
          abacContext: deniedCtx,
        }),
      );
      expect.fail("expected deny");
    } catch (error) {
      expect(error).toBeInstanceOf(ConflictException);
      expect((error as ConflictException).getResponse()).toMatchObject({
        error: { policyId: "goods-receipt.book-value-limit" },
      });
    }

    await expect(
      guard.canActivate(
        fakeContext(abacProto.missingFactory, AbacTestController, {}),
      ),
    ).rejects.toBeInstanceOf(ForbiddenException);
  });
});