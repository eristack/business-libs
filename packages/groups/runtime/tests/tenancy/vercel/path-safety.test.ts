import { describe, expect, it } from "vitest";

import { createTenantGateway } from "../../../src/tenancy/vercel/index.js";
import {
  BASE,
  BOOKS_ORIGIN,
  createRecorder,
  MES_ORIGIN,
  SECRET,
} from "./helpers.js";

const apps = { mes: MES_ORIGIN, books: BOOKS_ORIGIN };

describe("tenant gateway path safety", () => {
  const attacks = [
    "/mes%2f../books/secret",
    "/mes%2Fsecret",
    "/mes%5c../books",
    "/mes\\../books",
    "/mes/..%2fbooks",
    "/mes/%2e%2e/books",
    "/%2e%2e/books/",
    "/mes/../books/secret",
    "/books/../mes/secret",
  ];

  it.each(attacks)(
    "never forwards %s outside the chosen app origin or into another app",
    async (path) => {
      const recorder = createRecorder();
      const gateway = createTenantGateway({
        baseDomain: BASE,
        apps,
        secret: SECRET,
        fetch: recorder.fetch,
      });
      const response = await gateway(
        new Request(`https://acme.${BASE}${path}`, {
          headers: { host: `acme.${BASE}` },
        }),
      );

      for (const call of recorder.calls) {
        const upstream = new URL(call.url);
        expect([MES_ORIGIN, BOOKS_ORIGIN]).toContain(upstream.origin);
        if (path.includes("mes") && !path.includes("books")) {
          expect(upstream.origin).toBe(MES_ORIGIN);
        }
        expect(upstream.pathname.includes("..")).toBe(false);
      }

      if (response.status !== 404 && response.status !== 308) {
        expect(recorder.calls.length).toBeGreaterThan(0);
        const origin = new URL(recorder.calls[0]!.url).origin;
        expect(origin === MES_ORIGIN || origin === BOOKS_ORIGIN).toBe(true);
      }
    },
  );

  it("normalizes /mes/a/../b so the upstream stays inside mes", async () => {
    const recorder = createRecorder();
    const gateway = createTenantGateway({
      baseDomain: BASE,
      apps,
      secret: SECRET,
      fetch: recorder.fetch,
    });
    const response = await gateway(
      new Request(`https://acme.${BASE}/mes/a/../b`, {
        headers: { host: `acme.${BASE}` },
      }),
    );
    expect(response.status).toBe(200);
    expect(recorder.calls).toHaveLength(1);
    expect(new URL(recorder.calls[0]!.url).origin).toBe(MES_ORIGIN);
    expect(recorder.calls[0]!.url).toBe(`${MES_ORIGIN}/b`);
  });
});
