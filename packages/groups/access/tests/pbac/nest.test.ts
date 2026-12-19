import "reflect-metadata";
import { ConflictException, ExecutionContext } from "@nestjs/common";
import { Reflector } from "@nestjs/core";
import { Test, type TestingModule } from "@nestjs/testing";
import { afterEach, describe, expect, it } from "vitest";
import { createPbac, documents } from "../../src/pbac/index.js";
import {
  PBAC,
  PbacGuard,
  PbacInputFactory,
  PbacModule,
  RequireBusinessPolicy,
} from "../../src/pbac/nest/index.js";

function createPbacCore() {
  const pbac = createPbac();
  pbac.registerPolicy({
    id: "purchase-order.can-receive",
    evaluate: documents.positiveAmount(
      "outstandingMinor",
      "Purchase order outstanding must be greater than 0",
    ),
  });
  return pbac;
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

class PbacTestController {
  undecorated() {}
  allowed() {}
  denied() {}
  missingFactory() {}
}

const pbacProto = PbacTestController.prototype;
const pbacFactory = PbacInputFactory(
  (req: { pbacInput?: unknown }) => req.pbacInput!,
);
for (const key of ["allowed", "denied"] as const) {
  RequireBusinessPolicy("purchase-order.can-receive")(
    pbacProto,
    key,
    Object.getOwnPropertyDescriptor(pbacProto, key)!,
  );
  pbacFactory(pbacProto, key, Object.getOwnPropertyDescriptor(pbacProto, key)!);
}
RequireBusinessPolicy("purchase-order.can-receive")(
  pbacProto,
  "missingFactory",
  Object.getOwnPropertyDescriptor(pbacProto, "missingFactory")!,
);

describe("pbac nest", () => {
  let module: TestingModule;

  afterEach(async () => {
    if (module) await module.close();
  });

  it("records @Inject tokens on both constructor params (tsup strips design:paramtypes)", () => {
    const deps = Reflect.getMetadata("self:paramtypes", PbacGuard) as Array<{
      index: number;
      param: unknown;
    }>;
    const paramAt = (index: number) =>
      deps.find((d) => d.index === index)?.param;
    expect(paramAt(0)).toBe(Reflector);
    expect(paramAt(1)).toBe(PBAC);
  });

  it("wires PbacGuard via the module", async () => {
    const pbac = createPbacCore();
    module = await Test.createTestingModule({
      imports: [PbacModule.forRoot({ pbac })],
    }).compile();
    const guard = module.get(PbacGuard);

    expect(
      await guard.canActivate(
        fakeContext(pbacProto.undecorated, PbacTestController, {}),
      ),
    ).toBe(true);

    expect(
      await guard.canActivate(
        fakeContext(pbacProto.allowed, PbacTestController, {
          pbacInput: { document: { id: "po_1", outstandingMinor: 1500 } },
        }),
      ),
    ).toBe(true);

    await expect(
      guard.canActivate(
        fakeContext(pbacProto.denied, PbacTestController, {
          pbacInput: { document: { id: "po_1", outstandingMinor: 0 } },
        }),
      ),
    ).rejects.toBeInstanceOf(ConflictException);

    await expect(
      guard.canActivate(
        fakeContext(pbacProto.missingFactory, PbacTestController, {}),
      ),
    ).rejects.toBeInstanceOf(ConflictException);
  });
});