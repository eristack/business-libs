import { describe, expect, it } from "vitest";

import { fromSignedHeader } from "../../../src/tenancy/core/signed.js";
import { createTenantGateway } from "../../../src/tenancy/vercel/index.js";
import {
  ADMIN_ORIGIN,
  BASE,
  createRecorder,
  gatewayRequest,
  headerRecord,
  MES_ORIGIN,
  SECRET,
} from "./helpers.js";

describe("tenant gateway signatures", () => {
  const nowMs = 1_700_000_000_000;

  it("round-trips signed headers through fromSignedHeader", async () => {
    const recorder = createRecorder();
    const gateway = createTenantGateway({
      baseDomain: BASE,
      apps: { mes: MES_ORIGIN },
      secret: SECRET,
      fetch: recorder.fetch,
      now: () => nowMs,
    });
    await gateway(gatewayRequest("/mes/api"));
    const headers = headerRecord(recorder.calls[0]!.headers);
    const source = fromSignedHeader({ secret: SECRET, now: () => nowMs });
    expect(await source({ headers })).toBe("acme");
  });

  it("rejects the forwarded headers when the verifier uses a different secret", async () => {
    const recorder = createRecorder();
    const gateway = createTenantGateway({
      baseDomain: BASE,
      apps: { mes: MES_ORIGIN },
      secret: SECRET,
      fetch: recorder.fetch,
      now: () => nowMs,
    });
    await gateway(gatewayRequest("/mes/api"));
    const headers = headerRecord(recorder.calls[0]!.headers);
    const source = fromSignedHeader({
      secret: "other-secret",
      now: () => nowMs,
    });
    expect(await source({ headers })).toBeNull();
  });

  it("rejects the forwarded headers after the timestamp is stale", async () => {
    const recorder = createRecorder();
    const gateway = createTenantGateway({
      baseDomain: BASE,
      apps: { mes: MES_ORIGIN },
      secret: SECRET,
      fetch: recorder.fetch,
      now: () => nowMs,
    });
    await gateway(gatewayRequest("/mes/api"));
    const headers = headerRecord(recorder.calls[0]!.headers);
    const source = fromSignedHeader({
      secret: SECRET,
      now: () => nowMs + 300_001,
    });
    expect(await source({ headers })).toBeNull();
  });

  it("does not attach tenant headers on reserved forwards", async () => {
    const recorder = createRecorder();
    const gateway = createTenantGateway({
      baseDomain: BASE,
      apps: { mes: MES_ORIGIN },
      reserved: { admin: ADMIN_ORIGIN },
      secret: SECRET,
      fetch: recorder.fetch,
      now: () => nowMs,
    });
    await gateway(gatewayRequest("/dashboard", { host: `admin.${BASE}` }));
    expect(recorder.calls[0]?.headers.get("x-eristack-tenant")).toBeNull();
    expect(recorder.calls[0]?.headers.get("x-eristack-tenant-sig")).toBeNull();
  });
});
