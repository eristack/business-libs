import { describe, expect, it } from "vitest";

import { createTenantGateway } from "../../../src/tenancy/vercel/index.js";
import {
  BASE,
  createRecorder,
  gatewayRequest,
  MES_ORIGIN,
  SECRET,
} from "./helpers.js";

describe("tenant gateway request forwarding", () => {
  it("strips forged tenant headers of any casing and replaces them", async () => {
    const recorder = createRecorder();
    const gateway = createTenantGateway({
      baseDomain: BASE,
      apps: { mes: MES_ORIGIN },
      secret: SECRET,
      fetch: recorder.fetch,
      now: () => 1_700_000_000_000,
    });
    await gateway(
      gatewayRequest("/mes/api", {
        headers: {
          "X-Eristack-Tenant": "evil",
          "X-ERISTACK-TENANT-SIG": "1.forged",
        },
      }),
    );
    const headers = recorder.calls[0]!.headers;
    expect(headers.get("x-eristack-tenant")).toBe("acme");
    expect(headers.get("x-eristack-tenant-sig")).not.toBe("1.forged");
    expect(headers.get("x-eristack-tenant")).not.toBe("evil");
  });

  it("adds signed tenant headers when the client sent none", async () => {
    const recorder = createRecorder();
    const gateway = createTenantGateway({
      baseDomain: BASE,
      apps: { mes: MES_ORIGIN },
      secret: SECRET,
      fetch: recorder.fetch,
    });
    await gateway(gatewayRequest("/mes/api"));
    expect(recorder.calls[0]?.headers.get("x-eristack-tenant")).toBe("acme");
    expect(recorder.calls[0]?.headers.get("x-eristack-tenant-sig")).toMatch(
      /^\d+\.[0-9a-f]+$/,
    );
  });

  it("drops hop-by-hop request headers and sets forwarded headers", async () => {
    const recorder = createRecorder();
    const gateway = createTenantGateway({
      baseDomain: BASE,
      apps: { mes: MES_ORIGIN },
      secret: SECRET,
      fetch: recorder.fetch,
    });
    await gateway(
      gatewayRequest("/mes/api", {
        host: `Acme.${BASE}:8443`,
        headers: {
          connection: "keep-alive",
          "keep-alive": "timeout=5",
          "proxy-authenticate": "Basic",
          "proxy-authorization": "Basic abc",
          te: "trailers",
          trailer: "Expires",
          "transfer-encoding": "chunked",
          upgrade: "websocket",
          "content-length": "12",
          "x-custom": "keep-me",
          "x-forwarded-proto": "https",
        },
      }),
    );
    const headers = recorder.calls[0]!.headers;
    expect(headers.get("connection")).toBeNull();
    expect(headers.get("keep-alive")).toBeNull();
    expect(headers.get("proxy-authenticate")).toBeNull();
    expect(headers.get("proxy-authorization")).toBeNull();
    expect(headers.get("te")).toBeNull();
    expect(headers.get("trailer")).toBeNull();
    expect(headers.get("transfer-encoding")).toBeNull();
    expect(headers.get("upgrade")).toBeNull();
    expect(headers.get("content-length")).toBeNull();
    expect(headers.get("host")).not.toBe(`Acme.${BASE}:8443`);
    expect(headers.get("x-custom")).toBe("keep-me");
    expect(headers.get("x-forwarded-host")).toBe(`Acme.${BASE}:8443`);
    expect(headers.get("x-forwarded-proto")).toBe("https");
    expect(headers.get("x-forwarded-prefix")).toBe("/mes");
    expect(recorder.calls[0]?.redirect).toBe("manual");
  });

  it("uses the request URL protocol when x-forwarded-proto is absent", async () => {
    const recorder = createRecorder();
    const gateway = createTenantGateway({
      baseDomain: BASE,
      apps: { mes: MES_ORIGIN },
      secret: SECRET,
      fetch: recorder.fetch,
    });
    await gateway(gatewayRequest("/mes/api"));
    expect(recorder.calls[0]?.headers.get("x-forwarded-proto")).toBe("https");
  });

  it("passes a JSON POST body through to the upstream", async () => {
    const recorder = createRecorder();
    const gateway = createTenantGateway({
      baseDomain: BASE,
      apps: { mes: MES_ORIGIN },
      secret: SECRET,
      fetch: recorder.fetch,
    });
    await gateway(
      gatewayRequest("/mes/api", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ hello: "world" }),
      }),
    );
    expect(recorder.calls[0]?.method).toBe("POST");
    expect(recorder.calls[0]?.bodyText).toBe(JSON.stringify({ hello: "world" }));
  });

  it("passes a stream POST body through to the upstream", async () => {
    const recorder = createRecorder();
    const gateway = createTenantGateway({
      baseDomain: BASE,
      apps: { mes: MES_ORIGIN },
      secret: SECRET,
      fetch: recorder.fetch,
    });
    const stream = new ReadableStream({
      start(controller) {
        controller.enqueue(new TextEncoder().encode("stream-body"));
        controller.close();
      },
    });
    await gateway(
      gatewayRequest("/mes/api", {
        method: "POST",
        body: stream,
        duplex: "half",
      } as RequestInit & { duplex: "half" }),
    );
    expect(recorder.calls[0]?.bodyText).toBe("stream-body");
  });
});
