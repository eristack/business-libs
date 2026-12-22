import { describe, expect, it } from "vitest";

import {
  createTenantGateway,
  parseGatewayPath,
} from "../../../src/tenancy/vercel/index.js";
import {
  ADMIN_ORIGIN,
  BASE,
  BOOKS_ORIGIN,
  createRecorder,
  gatewayRequest,
  LANDING_ORIGIN,
  MES_ORIGIN,
  SECRET,
} from "./helpers.js";

const apps = { mes: MES_ORIGIN, books: BOOKS_ORIGIN };

function makeGateway(
  fetchImpl: typeof fetch,
  extra: { landing?: string; reserved?: Record<string, string> } = {},
) {
  return createTenantGateway({
    baseDomain: BASE,
    apps,
    landing: extra.landing ?? LANDING_ORIGIN,
    reserved: extra.reserved ?? { admin: ADMIN_ORIGIN },
    secret: SECRET,
    fetch: fetchImpl,
  });
}

describe("parseGatewayPath", () => {
  it("maps landing, app root redirect, deep paths, and unknown apps", () => {
    expect(parseGatewayPath("/", apps)).toBe("landing");
    expect(parseGatewayPath("/mes", apps)).toEqual({ redirect: "/mes/" });
    expect(parseGatewayPath("/mes/", apps)).toEqual({ app: "mes", rest: "/" });
    expect(parseGatewayPath("/mes/api/x", apps)).toEqual({
      app: "mes",
      rest: "/api/x",
    });
    expect(parseGatewayPath("/unknown/x", apps)).toBeNull();
  });
});

describe("tenant gateway routing", () => {
  it("forwards landing at / with tenant headers", async () => {
    const recorder = createRecorder();
    const gateway = makeGateway(recorder.fetch);
    const response = await gateway(gatewayRequest("/"));
    expect(response.status).toBe(200);
    expect(recorder.calls).toHaveLength(1);
    expect(recorder.calls[0]?.url).toBe(`${LANDING_ORIGIN}/`);
    expect(recorder.calls[0]?.headers.get("x-eristack-tenant")).toBe("acme");
    expect(recorder.calls[0]?.headers.get("x-forwarded-prefix")).toBeNull();
  });

  it("returns 404 for / when landing is omitted", async () => {
    const recorder = createRecorder();
    const gateway = createTenantGateway({
      baseDomain: BASE,
      apps,
      secret: SECRET,
      fetch: recorder.fetch,
    });
    const response = await gateway(gatewayRequest("/"));
    expect(response.status).toBe(404);
    expect(await response.text()).toBe("Not found");
    expect(recorder.calls).toHaveLength(0);
  });

  it("redirects /{app} to /{app}/ with 308 and keeps the query", async () => {
    const recorder = createRecorder();
    const gateway = makeGateway(recorder.fetch);
    const response = await gateway(gatewayRequest("/mes?tab=1"));
    expect(response.status).toBe(308);
    expect(response.headers.get("location")).toBe("/mes/?tab=1");
    expect(recorder.calls).toHaveLength(0);
  });

  it("strips the app prefix and keeps the query on deep paths", async () => {
    const recorder = createRecorder();
    const gateway = makeGateway(recorder.fetch);
    await gateway(gatewayRequest("/mes/api/x?y=1"));
    expect(recorder.calls[0]?.url).toBe(`${MES_ORIGIN}/api/x?y=1`);
    await gateway(gatewayRequest("/mes/"));
    expect(recorder.calls[1]?.url).toBe(`${MES_ORIGIN}/`);
  });

  it("returns 404 for an unknown app, apex, other domain, nested label, and www", async () => {
    const recorder = createRecorder();
    const gateway = makeGateway(recorder.fetch);
    const cases = [
      gatewayRequest("/unknown/"),
      gatewayRequest("/", { host: BASE }),
      gatewayRequest("/mes/", { host: "acme.other.com" }),
      gatewayRequest("/mes/", { host: `a.b.${BASE}` }),
      gatewayRequest("/mes/", { host: `www.${BASE}` }),
    ];
    for (const request of cases) {
      const response = await gateway(request);
      expect(response.status).toBe(404);
      expect(await response.text()).toBe("Not found");
    }
    expect(recorder.calls).toHaveLength(0);
  });

  it("forwards a configured reserved label with the full path and no tenant headers", async () => {
    const recorder = createRecorder();
    const gateway = makeGateway(recorder.fetch);
    const response = await gateway(
      gatewayRequest("/ops/health?x=1", { host: `admin.${BASE}` }),
    );
    expect(response.status).toBe(200);
    expect(recorder.calls[0]?.url).toBe(`${ADMIN_ORIGIN}/ops/health?x=1`);
    expect(recorder.calls[0]?.headers.get("x-eristack-tenant")).toBeNull();
    expect(recorder.calls[0]?.headers.get("x-eristack-tenant-sig")).toBeNull();
    expect(recorder.calls[0]?.headers.get("x-forwarded-prefix")).toBeNull();
  });

  it("accepts a host with a port and mixed case", async () => {
    const recorder = createRecorder();
    const gateway = makeGateway(recorder.fetch);
    const response = await gateway(
      gatewayRequest("/mes/api/x", { host: `Acme.${BASE}:443` }),
    );
    expect(response.status).toBe(200);
    expect(recorder.calls[0]?.url).toBe(`${MES_ORIGIN}/api/x`);
    expect(recorder.calls[0]?.headers.get("x-eristack-tenant")).toBe("acme");
  });
});
