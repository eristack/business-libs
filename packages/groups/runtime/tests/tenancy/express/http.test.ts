import dns from "node:dns";
import http from "node:http";

import express from "express";
import { afterEach, describe, expect, it } from "vitest";

import { currentTenant } from "../../../src/tenancy/core/context.js";
import {
  createMemoryTenantStore,
  createTenantResolver,
  createTenantRuntime,
  fromHost,
  fromSignedHeader,
  parseTenantKey,
  signTenantHeaders,
  TenantMissingError,
  type TenantRecord,
} from "../../../src/tenancy/core/index.js";
import {
  tenancyMiddleware,
  tenantCtx,
  tenantErrorHandler,
  type TenantRequest,
} from "../../../src/tenancy/express/index.js";
import { createFakeTenantStorage } from "../helpers.js";

const acme = parseTenantKey("acme");
const beta = parseTenantKey("beta");

type Ctx = { key: string; label: string };

const originalLookup = dns.lookup.bind(dns);

function isDemoHost(hostname: string): boolean {
  return hostname === "demo.test" || hostname.endsWith(".demo.test");
}

function installDemoDns(): void {
  dns.lookup = ((
    hostname: string,
    options: unknown,
    callback?: unknown,
  ) => {
    const cb = (typeof options === "function" ? options : callback) as (
      err: NodeJS.ErrnoException | null,
      address: string,
      family: number,
    ) => void;
    const opts = typeof options === "function" ? {} : options;
    if (isDemoHost(hostname)) {
      return originalLookup("127.0.0.1", opts as dns.LookupOptions, cb);
    }
    return originalLookup(
      hostname,
      opts as dns.LookupOptions,
      cb,
    );
  }) as typeof dns.lookup;
}

function restoreDns(): void {
  dns.lookup = originalLookup;
}

async function listen(app: express.Express): Promise<{
  port: number;
  close: () => Promise<void>;
}> {
  const server = http.createServer(app);
  await new Promise<void>((resolve) => {
    server.listen(0, "127.0.0.1", () => resolve());
  });
  const address = server.address();
  const port = typeof address === "object" && address ? address.port : 0;
  return {
    port,
    close: () =>
      new Promise((resolve, reject) => {
        server.close((err) => (err ? reject(err) : resolve()));
      }),
  };
}

async function jsonFetch(
  url: string,
  init?: RequestInit,
): Promise<{ status: number; body: unknown }> {
  const response = await fetch(url, init);
  return { status: response.status, body: await response.json() };
}

describe("tenancy express", () => {
  const closers: Array<() => Promise<void>> = [];

  afterEach(async () => {
    restoreDns();
    await Promise.all(closers.splice(0).map((close) => close()));
  });

  async function setupRuntime() {
    const store = createMemoryTenantStore();
    const storage = createFakeTenantStorage();
    const runtime = createTenantRuntime({
      store,
      storage,
      build: async (_handle, key) =>
        ({
          key,
          label: key === acme ? "ACME" : key === beta ? "BETA" : key,
        }) satisfies Ctx,
    });
    closers.push(() => runtime.closeAll());
    return { store, storage, runtime };
  }

  async function seedStatus(
    store: ReturnType<typeof createMemoryTenantStore>,
    key: typeof acme,
    status: TenantRecord["status"],
  ) {
    await store.put({
      key,
      name: key,
      status,
      createdAt: "2026-01-01T00:00:00.000Z",
      updatedAt: "2026-01-01T00:00:00.000Z",
      meta: {},
    });
  }

  it("serves two tenants in one process and keeps ALS across await and concurrency", async () => {
    installDemoDns();
    const { runtime } = await setupRuntime();
    await runtime.provision({ key: "acme", name: "Acme" });
    await runtime.provision({ key: "beta", name: "Beta" });

    const resolver = createTenantResolver([fromHost({ baseDomain: "demo.test" })]);
    const app = express();
    app.use(tenancyMiddleware({ resolver, runtime }));
    app.get("/who", async (req, res) => {
      await new Promise((resolve) => {
        setTimeout(resolve, 5 + Math.floor(Math.random() * 20));
      });
      const ctx = tenantCtx<Ctx>(req);
      const tenantReq = req as TenantRequest<Ctx>;
      res.json({
        tenant: tenantReq.tenant,
        label: ctx.label,
        ambient: currentTenant(),
      });
    });
    app.use(tenantErrorHandler());

    const server = await listen(app);
    closers.push(server.close);

    const acmeOnce = await jsonFetch(`http://acme.demo.test:${server.port}/who`);
    expect(acmeOnce.status).toBe(200);
    expect(acmeOnce.body).toEqual({
      tenant: "acme",
      label: "ACME",
      ambient: "acme",
    });

    const betaOnce = await jsonFetch(`http://beta.demo.test:${server.port}/who`);
    expect(betaOnce.status).toBe(200);
    expect(betaOnce.body).toEqual({
      tenant: "beta",
      label: "BETA",
      ambient: "beta",
    });

    const concurrent = await Promise.all(
      Array.from({ length: 50 }, (_, index) => {
        const host = index % 2 === 0 ? "acme" : "beta";
        return jsonFetch(`http://${host}.demo.test:${server.port}/who`);
      }),
    );
    for (const [index, result] of concurrent.entries()) {
      const expected = index % 2 === 0 ? "acme" : "beta";
      expect(result.status).toBe(200);
      expect(result.body).toEqual({
        tenant: expected,
        label: expected === "acme" ? "ACME" : "BETA",
        ambient: expected,
      });
    }
  });

  it("maps tenant errors and lets non-tenant errors pass through", async () => {
    installDemoDns();
    const { store, runtime } = await setupRuntime();
    await runtime.provision({ key: "acme", name: "Acme" });
    await seedStatus(store, parseTenantKey("hold"), "suspended");
    await seedStatus(store, parseTenantKey("wait"), "provisioning");

    const resolver = createTenantResolver([fromHost({ baseDomain: "demo.test" })]);
    const app = express();
    app.use(tenancyMiddleware({ resolver, runtime }));
    app.get("/who", (req, res) => {
      res.json({ tenant: (req as TenantRequest<Ctx>).tenant });
    });
    app.get("/boom", () => {
      throw new Error("boom");
    });
    app.use(tenantErrorHandler());
    app.use(
      (
        err: unknown,
        _req: express.Request,
        res: express.Response,
        _next: express.NextFunction,
      ) => {
        const message = err instanceof Error ? err.message : String(err);
        res.status(500).json({ error: "PASSTHROUGH", message });
      },
    );

    const server = await listen(app);
    closers.push(server.close);

    const missingHost = await jsonFetch(
      `http://unknown.demo.test:${server.port}/who`,
    );
    expect(missingHost.status).toBe(404);
    expect(missingHost.body).toMatchObject({ error: "TENANT_NOT_FOUND" });

    const suspended = await jsonFetch(
      `http://hold.demo.test:${server.port}/who`,
    );
    expect(suspended.status).toBe(423);
    expect(suspended.body).toMatchObject({ error: "TENANT_SUSPENDED" });

    const busy = await jsonFetch(`http://wait.demo.test:${server.port}/who`);
    expect(busy.status).toBe(409);
    expect(busy.body).toMatchObject({ error: "TENANT_BUSY" });

    const noTenant = await jsonFetch(`http://127.0.0.1:${server.port}/who`);
    expect(noTenant.status).toBe(400);
    expect(noTenant.body).toMatchObject({ error: "TENANT_MISSING" });

    const boom = await jsonFetch(`http://acme.demo.test:${server.port}/boom`);
    expect(boom.status).toBe(500);
    expect(boom.body).toEqual({ error: "PASSTHROUGH", message: "boom" });
  });

  it("lets optional routes run without a tenant and tenantCtx throws there", async () => {
    const { runtime } = await setupRuntime();
    await runtime.provision({ key: "acme", name: "Acme" });
    const resolver = createTenantResolver([fromHost({ baseDomain: "demo.test" })]);
    const app = express();
    app.use(tenancyMiddleware({ resolver, runtime, optional: true }));
    app.get("/who", (req, res) => {
      let threw = false;
      try {
        tenantCtx(req);
      } catch (err) {
        threw = err instanceof TenantMissingError;
      }
      res.json({
        tenant: (req as TenantRequest<Ctx>).tenant ?? null,
        threw,
      });
    });
    app.use(tenantErrorHandler());

    const server = await listen(app);
    closers.push(server.close);

    const result = await jsonFetch(`http://127.0.0.1:${server.port}/who`);
    expect(result.status).toBe(200);
    expect(result.body).toEqual({ tenant: null, threw: true });
  });

  it("accepts a signed tenant header and rejects a tampered one", async () => {
    const { runtime } = await setupRuntime();
    await runtime.provision({ key: "acme", name: "Acme" });
    const secret = "tenant-secret";
    const resolver = createTenantResolver([fromSignedHeader({ secret })]);
    const app = express();
    app.use(tenancyMiddleware({ resolver, runtime }));
    app.get("/who", (req, res) => {
      res.json({
        tenant: (req as TenantRequest<Ctx>).tenant,
        ambient: currentTenant(),
      });
    });
    app.use(tenantErrorHandler());

    const server = await listen(app);
    closers.push(server.close);

    const signed = signTenantHeaders({ secret, tenant: acme });
    const good = await jsonFetch(`http://127.0.0.1:${server.port}/who`, {
      headers: signed,
    });
    expect(good.status).toBe(200);
    expect(good.body).toEqual({ tenant: "acme", ambient: "acme" });

    const tampered = await jsonFetch(`http://127.0.0.1:${server.port}/who`, {
      headers: {
        ...signed,
        "x-eristack-tenant-sig": `${signed["x-eristack-tenant-sig"]}ff`,
      },
    });
    expect(tampered.status).toBe(400);
    expect(tampered.body).toMatchObject({ error: "TENANT_MISSING" });
  });
});
