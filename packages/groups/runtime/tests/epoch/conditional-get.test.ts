import { describe, expect, it } from "vitest";
import {
  conditionalGet,
  createEpoch,
  MASTER_CACHE_HEADERS,
} from "../../src/epoch/index.js";
import { createMemoryEpochStore } from "../../src/epoch/testing/index.js";

describe("conditionalGet", () => {
  it("returns 200 first, then 304 on If-None-Match, and always Vary: Authorization", async () => {
    const epoch = createEpoch({ store: createMemoryEpochStore() });
    const body = { items: [{ id: "a", name: "Ada" }] };

    const first = await conditionalGet({
      epoch,
      scopes: ["products"],
      body,
      extraHeaders: { ...MASTER_CACHE_HEADERS },
    });
    expect(first.status).toBe(200);
    expect(first.body).toEqual(body);
    expect(first.headers.Vary).toBe("Authorization");
    expect(first.headers["Cache-Control"]).toBe("private, max-age=300");
    expect(first.headers.ETag).toMatch(/^".+"$/);

    const repeat = await conditionalGet({
      headers: { "If-None-Match": first.headers.ETag },
      epoch,
      scopes: ["products"],
      body,
    });
    expect(repeat.status).toBe(304);
    expect(repeat.body).toBeNull();
    expect(repeat.headers.ETag).toBe(first.headers.ETag);
    expect(repeat.headers.Vary).toBe("Authorization");
  });

  it("changes the ETag when an epoch bumps", async () => {
    const epoch = createEpoch({ store: createMemoryEpochStore() });
    const body = { ok: true };
    const first = await conditionalGet({
      epoch,
      scopes: ["orders"],
      body,
    });

    await epoch.bump("orders");

    const afterBump = await conditionalGet({
      headers: { "if-none-match": first.headers.ETag },
      epoch,
      scopes: ["orders"],
      body,
    });
    expect(afterBump.status).toBe(200);
    expect(afterBump.headers.ETag).not.toBe(first.headers.ETag);
  });

  it("changes the ETag when the body changes", async () => {
    const epoch = createEpoch({ store: createMemoryEpochStore() });
    const first = await conditionalGet({
      epoch,
      scopes: ["orders"],
      body: { total: "10.00" },
    });
    const changed = await conditionalGet({
      headers: { "If-None-Match": first.headers.ETag },
      epoch,
      scopes: ["orders"],
      body: { total: "10.01" },
    });
    expect(changed.status).toBe(200);
    expect(changed.headers.ETag).not.toBe(first.headers.ETag);
  });
});
