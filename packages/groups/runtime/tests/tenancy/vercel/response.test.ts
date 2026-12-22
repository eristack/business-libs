import { describe, expect, it } from "vitest";

import { createTenantGateway } from "../../../src/tenancy/vercel/index.js";
import {
  ADMIN_ORIGIN,
  BASE,
  createRecorder,
  gatewayRequest,
  LANDING_ORIGIN,
  MES_ORIGIN,
  SECRET,
} from "./helpers.js";

describe("tenant gateway responses", () => {
  it("passes upstream status, headers, and body through", async () => {
    const recorder = createRecorder(
      () =>
        new Response("created", {
          status: 201,
          headers: {
            "x-upstream": "yes",
            "content-type": "text/plain",
            "content-encoding": "identity",
          },
        }),
    );
    const gateway = createTenantGateway({
      baseDomain: BASE,
      apps: { mes: MES_ORIGIN },
      secret: SECRET,
      fetch: recorder.fetch,
    });
    const response = await gateway(gatewayRequest("/mes/api"));
    expect(response.status).toBe(201);
    expect(response.headers.get("x-upstream")).toBe("yes");
    // fetch has already decoded the body, so encoding headers must not reach the client
    expect(response.headers.get("content-encoding")).toBeNull();
    expect(await response.text()).toBe("created");
  });

  it("preserves multiple Set-Cookie values", async () => {
    const recorder = createRecorder(() => {
      const headers = new Headers();
      headers.append("set-cookie", "a=1; Path=/");
      headers.append("set-cookie", "b=2; Path=/");
      return new Response("ok", { status: 200, headers });
    });
    const gateway = createTenantGateway({
      baseDomain: BASE,
      apps: { mes: MES_ORIGIN },
      secret: SECRET,
      fetch: recorder.fetch,
    });
    const response = await gateway(gatewayRequest("/mes/api"));
    expect(response.headers.getSetCookie()).toEqual([
      "a=1; Path=/",
      "b=2; Path=/",
    ]);
  });

  it("rewrites Location for app, landing, and reserved upstreams", async () => {
    const recorder = createRecorder((request) => {
      const origin = new URL(request.url).origin;
      return new Response(null, {
        status: 302,
        headers: { location: `${origin}/next` },
      });
    });
    const gateway = createTenantGateway({
      baseDomain: BASE,
      apps: { mes: MES_ORIGIN },
      landing: LANDING_ORIGIN,
      reserved: { admin: ADMIN_ORIGIN },
      secret: SECRET,
      fetch: recorder.fetch,
    });

    const appResponse = await gateway(gatewayRequest("/mes/go"));
    expect(appResponse.headers.get("location")).toBe(
      `https://acme.${BASE}/mes/next`,
    );

    const landingResponse = await gateway(gatewayRequest("/"));
    expect(landingResponse.headers.get("location")).toBe(
      `https://acme.${BASE}/next`,
    );

    const reservedResponse = await gateway(
      gatewayRequest("/go", { host: `admin.${BASE}` }),
    );
    expect(reservedResponse.headers.get("location")).toBe(
      `https://admin.${BASE}/next`,
    );
  });

  it("leaves a relative Location starting with / unchanged", async () => {
    const recorder = createRecorder(
      () =>
        new Response(null, {
          status: 302,
          headers: { location: "/mes/already" },
        }),
    );
    const gateway = createTenantGateway({
      baseDomain: BASE,
      apps: { mes: MES_ORIGIN },
      secret: SECRET,
      fetch: recorder.fetch,
    });
    const response = await gateway(gatewayRequest("/mes/go"));
    expect(response.headers.get("location")).toBe("/mes/already");
  });

  it("returns 502 without leaking the upstream URL when fetch rejects", async () => {
    const gateway = createTenantGateway({
      baseDomain: BASE,
      apps: { mes: MES_ORIGIN },
      secret: SECRET,
      fetch: async () => {
        throw new Error(`connect failed ${MES_ORIGIN}`);
      },
    });
    const response = await gateway(gatewayRequest("/mes/api"));
    expect(response.status).toBe(502);
    const body = await response.text();
    expect(JSON.parse(body)).toEqual({ error: "UPSTREAM_UNREACHABLE" });
    expect(body).not.toContain(MES_ORIGIN);
    expect(body).not.toContain(SECRET);
  });

  it("returns 504 when the upstream fetch exceeds timeoutMs", async () => {
    const gateway = createTenantGateway({
      baseDomain: BASE,
      apps: { mes: MES_ORIGIN },
      secret: SECRET,
      timeoutMs: 20,
      fetch: (_input, init) =>
        new Promise((_resolve, reject) => {
          const signal = init?.signal;
          if (signal == null) {
            reject(new Error("missing abort signal"));
            return;
          }
          if (signal.aborted) {
            reject(signal.reason);
            return;
          }
          signal.addEventListener("abort", () => {
            reject(signal.reason);
          });
        }),
    });
    const response = await gateway(gatewayRequest("/mes/api"));
    expect(response.status).toBe(504);
    const body = await response.text();
    expect(JSON.parse(body)).toEqual({ error: "UPSTREAM_TIMEOUT" });
    expect(body).not.toContain(MES_ORIGIN);
    expect(body).not.toContain(SECRET);
  });
});
