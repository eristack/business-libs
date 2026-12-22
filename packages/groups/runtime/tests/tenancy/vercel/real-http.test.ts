import { createServer, type Server } from "node:http";
import type { AddressInfo } from "node:net";
import { gzipSync } from "node:zlib";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { createTenantGateway } from "../../../src/tenancy/vercel/index.js";

// Real fetch against a real upstream: the fake-fetch tests cannot show how undici treats
// compressed bodies. undici decodes them but leaves `content-encoding` and `content-length`.
describe("gateway against a real upstream over HTTP", () => {
  let server: Server;
  let origin: string;
  const seen: Array<{ url: string; headers: Record<string, unknown> }> = [];

  beforeAll(async () => {
    server = createServer((req, res) => {
      seen.push({ url: req.url ?? "", headers: req.headers });
      if (req.url?.startsWith("/gz")) {
        const body = gzipSync(Buffer.from(JSON.stringify({ hello: "world" })));
        res.writeHead(200, {
          "content-type": "application/json",
          "content-encoding": "gzip",
          "content-length": body.length,
        });
        res.end(body);
        return;
      }
      res.writeHead(200, { "content-type": "text/plain" });
      res.end("plain");
    });
    await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
    origin = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
  });

  afterAll(() => new Promise<void>((resolve) => server.close(() => resolve())));

  function gateway() {
    return createTenantGateway({
      baseDomain: "demo.test",
      apps: { mes: origin },
      secret: "s3cret",
    });
  }

  it("returns a body the client can actually decode when the upstream compresses", async () => {
    const res = await gateway()(
      new Request("https://acme.demo.test/mes/gz", { headers: { host: "acme.demo.test", "accept-encoding": "gzip" } }),
    );
    expect(res.status).toBe(200);
    // Whatever the headers say must describe the bytes we return.
    expect(res.headers.get("content-encoding")).toBeNull();
    expect(await res.json()).toEqual({ hello: "world" });
  });

  it("sends the stripped path and signed headers to the real upstream", async () => {
    seen.length = 0;
    const res = await gateway()(
      new Request("https://acme.demo.test/mes/api/x?y=1", { headers: { host: "acme.demo.test" } }),
    );
    expect(await res.text()).toBe("plain");
    expect(seen[0]?.url).toBe("/api/x?y=1");
    expect(seen[0]?.headers["x-eristack-tenant"]).toBe("acme");
    expect(String(seen[0]?.headers["x-eristack-tenant-sig"])).toMatch(/^\d+\.[0-9a-f]{64}$/);
  });
});

describe("x-forwarded-proto handling", () => {
  it("does not reflect an arbitrary client-supplied protocol into redirects", async () => {
    const gw = createTenantGateway({
      baseDomain: "demo.test",
      apps: { mes: "https://up.example" },
      secret: "s3cret",
      fetch: async () =>
        new Response(null, { status: 302, headers: { location: "https://up.example/next" } }),
    });
    const res = await gw(
      new Request("https://acme.demo.test/mes/go", {
        headers: { host: "acme.demo.test", "x-forwarded-proto": "javascript" },
      }),
    );
    expect(res.headers.get("location")).toBe("https://acme.demo.test/mes/next");
  });
});
