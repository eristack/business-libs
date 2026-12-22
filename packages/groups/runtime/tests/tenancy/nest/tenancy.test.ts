import "reflect-metadata";

import type { CallHandler, ExecutionContext } from "@nestjs/common";
import { ROUTE_ARGS_METADATA } from "@nestjs/common/constants";
import { firstValueFrom, from, of } from "rxjs";
import { afterEach, describe, expect, it } from "vitest";

import { currentTenant } from "../../../src/tenancy/core/context.js";
import {
  createMemoryTenantStore,
  createTenantResolver,
  createTenantRuntime,
  fromHost,
  parseTenantKey,
  TenantMissingError,
  TenantNotFoundError,
} from "../../../src/tenancy/core/index.js";
import {
  TENANCY_OPTIONS,
  TenancyInterceptor,
  TenancyModule,
  Tenant,
  TenantCtx,
  TenantExceptionFilter,
} from "../../../src/tenancy/nest/index.js";
import { createFakeTenantStorage } from "../helpers.js";

const acme = parseTenantKey("acme");

type Ctx = { key: string; label: string };

function fakeHttpContext(
  req: Record<string, unknown>,
  type: string = "http",
): ExecutionContext {
  return {
    getType: () => type,
    switchToHttp: () => ({
      getRequest: () => req,
      getResponse: () => ({}),
      getNext: () => undefined,
    }),
    getClass: () => class {},
    getHandler: () => () => undefined,
    getArgs: () => [],
    getArgByIndex: () => undefined,
    switchToRpc: () => {
      throw new Error("rpc");
    },
    switchToWs: () => {
      throw new Error("ws");
    },
  } as unknown as ExecutionContext; // fake ExecutionContext for interceptor/decorator tests
}

function handlerOf(factory: () => unknown): CallHandler {
  return { handle: () => from(Promise.resolve().then(factory)) };
}

describe("tenancy nest", () => {
  const runtimes: Array<{ closeAll(): Promise<void> }> = [];

  afterEach(async () => {
    await Promise.all(runtimes.splice(0).map((runtime) => runtime.closeAll()));
  });

  async function setup() {
    const store = createMemoryTenantStore();
    const storage = createFakeTenantStorage();
    const runtime = createTenantRuntime({
      store,
      storage,
      build: async (_handle, key) =>
        ({ key, label: "ACME" }) satisfies Ctx,
    });
    runtimes.push(runtime);
    await runtime.provision({ key: "acme", name: "Acme" });
    const resolver = createTenantResolver([
      fromHost({ baseDomain: "demo.test" }),
    ]);
    return { runtime, resolver };
  }

  it("sets the ambient tenant for the handler across await", async () => {
    const { runtime, resolver } = await setup();
    const interceptor = new TenancyInterceptor({ resolver, runtime });
    const req = { headers: { host: "acme.demo.test" } };
    const seen = await firstValueFrom(
      interceptor.intercept(
        fakeHttpContext(req),
        handlerOf(async () => {
          await Promise.resolve();
          return {
            tenant: req.tenant,
            ctx: req.tenantCtx,
            ambient: currentTenant(),
          };
        }),
      ),
    );
    expect(seen).toEqual({
      tenant: "acme",
      ctx: { key: "acme", label: "ACME" },
      ambient: "acme",
    });
    expect(currentTenant()).toBeNull();
  });

  it("passes non-HTTP contexts through untouched", async () => {
    const { runtime, resolver } = await setup();
    const interceptor = new TenancyInterceptor({ resolver, runtime });
    const value = await firstValueFrom(
      interceptor.intercept(fakeHttpContext({}, "rpc"), {
        handle: () => of("ok"),
      }),
    );
    expect(value).toBe("ok");
  });

  it("returns decorator values from a fake request", () => {
    class Probe {
      handler(_tenant: unknown, _ctx: unknown) {}
    }
    Tenant()(Probe.prototype, "handler", 0);
    TenantCtx()(Probe.prototype, "handler", 1);
    const metadata = Reflect.getMetadata(
      ROUTE_ARGS_METADATA,
      Probe,
      "handler",
    ) as Record<
      string,
      {
        index: number;
        factory: (data: unknown, ctx: ExecutionContext) => unknown;
      }
    >;
    const byIndex = (index: number) =>
      Object.values(metadata).find((entry) => entry.index === index)?.factory;
    const req = {
      tenant: acme,
      tenantCtx: { key: "acme", label: "ACME" },
    };
    const ctx = fakeHttpContext(req);
    expect(byIndex(0)?.(undefined, ctx)).toBe(acme);
    expect(byIndex(1)?.(undefined, ctx)).toEqual(req.tenantCtx);
    expect(() => byIndex(0)?.(undefined, fakeHttpContext({}))).toThrow(
      TenantMissingError,
    );
    expect(() => byIndex(1)?.(undefined, fakeHttpContext({}))).toThrow(
      TenantMissingError,
    );
  });

  it("maps tenant errors and rethrows unknown ones", () => {
    const filter = new TenantExceptionFilter();
    const json = { body: undefined as unknown };
    const res = {
      status(code: number) {
        json.body = { status: code };
        return this;
      },
      json(body: unknown) {
        json.body = { ...(json.body as object), body };
      },
    };
    const host = {
      switchToHttp: () => ({
        getResponse: () => res,
        getRequest: () => ({}),
        getNext: () => undefined,
      }),
    };

    filter.catch(new TenantNotFoundError("ghost"), host as never);
    expect(json.body).toEqual({
      status: 404,
      body: {
        error: "TENANT_NOT_FOUND",
        message: "Tenant not found: ghost",
        tenant: "ghost",
      },
    });

    expect(() => filter.catch(new Error("boom"), host as never)).toThrow("boom");
  });

  it("returns the expected module providers and exports", async () => {
    const { runtime, resolver } = await setup();
    const dynamic = TenancyModule.forRoot({ resolver, runtime });
    expect(dynamic.module).toBe(TenancyModule);
    expect(dynamic.global).toBe(false);
    expect(dynamic.exports).toEqual([
      TenancyInterceptor,
      TenantExceptionFilter,
      TENANCY_OPTIONS,
    ]);
    expect(dynamic.providers).toEqual(
      expect.arrayContaining([
        { provide: TENANCY_OPTIONS, useValue: { resolver, runtime } },
        TenancyInterceptor,
        TenantExceptionFilter,
      ]),
    );
  });

  it("records @Inject tokens on interceptor constructor params", () => {
    const deps = Reflect.getMetadata(
      "self:paramtypes",
      TenancyInterceptor,
    ) as Array<{ index: number; param: unknown }>;
    expect(deps.find((dep) => dep.index === 0)?.param).toBe(TENANCY_OPTIONS);
  });
});
