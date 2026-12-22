import { afterEach, describe, expect, it } from "vitest";

import {
  createTenantResolver,
  fromHeader,
  fromHost,
  fromSignedHeader,
  parseTenantKey,
  signTenantHeaders,
} from "../../src/tenancy/index.js";

const acme = parseTenantKey("acme");
const beta = parseTenantKey("beta");

describe("fromHost", () => {
  const source = fromHost({ baseDomain: "Example.COM" });

  it("reads a single subdomain label and strips the port", async () => {
    expect(await source({ host: "acme.example.com:443", headers: {} })).toBe(
      acme,
    );
  });

  it("lowercases the host before matching", async () => {
    expect(await source({ host: "Acme.Example.COM", headers: {} })).toBe(acme);
  });

  it("falls back to the host header", async () => {
    expect(
      await source({ headers: { Host: "beta.example.com" } }),
    ).toBe(beta);
  });

  it("returns null for the apex, nested labels, reserved labels, and the wrong domain", async () => {
    expect(await source({ host: "example.com", headers: {} })).toBeNull();
    expect(await source({ host: "a.b.example.com", headers: {} })).toBeNull();
    expect(await source({ host: "admin.example.com", headers: {} })).toBeNull();
    expect(await source({ host: "acme.other.com", headers: {} })).toBeNull();
    expect(await source({ host: "1acme.example.com", headers: {} })).toBeNull();
  });
});

describe("fromHeader", () => {
  const originalEnv = process.env.NODE_ENV;

  afterEach(() => {
    process.env.NODE_ENV = originalEnv;
  });

  it("reads a case-insensitive header and uses the first array value", async () => {
    const source = fromHeader({ name: "x-tenant" });
    expect(
      await source({ headers: { "X-Tenant": ["acme", "beta"] } }),
    ).toBe(acme);
    expect(await source({ headers: { "x-tenant": "NOPE" } })).toBeNull();
  });

  it("throws in production unless allowInProduction is true", () => {
    process.env.NODE_ENV = "production";
    expect(() => fromHeader({ name: "x-tenant" })).toThrow(/production/);
    expect(() =>
      fromHeader({ name: "x-tenant", allowInProduction: true }),
    ).not.toThrow();
  });
});

describe("signed tenant headers", () => {
  const secret = "tenant-secret";
  const nowMs = 1_700_000_000_000;

  it("accepts a fresh signature", async () => {
    const headers = signTenantHeaders({ secret, tenant: acme, nowMs });
    const source = fromSignedHeader({ secret, now: () => nowMs });
    expect(await source({ headers })).toBe(acme);
  });

  it("returns null for a bad signature, tampered tenant, wrong secret, stale stamp, future skew, malformed input, and missing headers", async () => {
    const signed = signTenantHeaders({ secret, tenant: acme, nowMs });
    const source = fromSignedHeader({
      secret,
      now: () => nowMs,
      maxSkewMs: 1_000,
    });

    expect(
      await source({
        headers: {
          ...signed,
          "x-eristack-tenant-sig": `${nowMs}.${"ab".repeat(32)}`,
        },
      }),
    ).toBeNull();

    expect(
      await source({
        headers: { ...signed, "x-eristack-tenant": "beta" },
      }),
    ).toBeNull();

    const otherSecret = fromSignedHeader({
      secret: "other-secret",
      now: () => nowMs,
    });
    expect(await otherSecret({ headers: signed })).toBeNull();

    const stale = fromSignedHeader({
      secret,
      now: () => nowMs + 1_001,
      maxSkewMs: 1_000,
    });
    expect(await stale({ headers: signed })).toBeNull();

    const future = fromSignedHeader({
      secret,
      now: () => nowMs - 1_001,
      maxSkewMs: 1_000,
    });
    expect(await future({ headers: signed })).toBeNull();

    expect(
      await source({
        headers: {
          "x-eristack-tenant": "acme",
          "x-eristack-tenant-sig": "not-a-signature",
        },
      }),
    ).toBeNull();

    expect(await source({ headers: { "x-eristack-tenant": "acme" } })).toBeNull();
    expect(
      await source({ headers: { "x-eristack-tenant-sig": signed["x-eristack-tenant-sig"] } }),
    ).toBeNull();
  });

  it("does not throw when the signature length does not match", async () => {
    const signed = signTenantHeaders({ secret, tenant: acme, nowMs });
    const source = fromSignedHeader({ secret, now: () => nowMs });
    expect(
      await source({
        headers: {
          ...signed,
          "x-eristack-tenant-sig": `${nowMs}.abcd`,
        },
      }),
    ).toBeNull();
  });
});

describe("createTenantResolver", () => {
  it("returns the first non-null source and otherwise the fallback", async () => {
    const resolver = createTenantResolver(
      [
        fromHost({ baseDomain: "example.com" }),
        fromHeader({ name: "x-tenant" }),
      ],
      { fallback: beta },
    );

    expect(
      await resolver.resolve({
        host: "acme.example.com",
        headers: { "x-tenant": "beta" },
      }),
    ).toBe(acme);

    expect(
      await resolver.resolve({
        host: "example.com",
        headers: { "x-tenant": "beta" },
      }),
    ).toBe(beta);

    expect(
      await resolver.resolve({ host: "example.com", headers: {} }),
    ).toBe(beta);
  });

  it("propagates a throwing source", async () => {
    const resolver = createTenantResolver([
      async () => {
        throw new Error("source failed");
      },
    ]);
    await expect(resolver.resolve({ headers: {} })).rejects.toThrow(
      "source failed",
    );
  });
});
