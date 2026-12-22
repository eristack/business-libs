import { describe, expect, it } from "vitest";

import { createIdempotencyGuard } from "../../src/idempotency/core/guard.js";
import { createMemoryIdempotencyStore } from "../../src/idempotency/testing/index.js";
import { createLogger } from "../../src/logger/core/create-logger.js";
import type { LogRecord } from "../../src/logger/core/types.js";
import { parseTenantKey, runWithTenant } from "../../src/tenancy/core/index.js";

const acme = parseTenantKey("acme");
const beta = parseTenantKey("beta");

describe("tenant propagation", () => {
  it("fills logger context.tenantId from the ambient tenant unless already set", () => {
    const lines: string[] = [];
    const log = createLogger({ sink: (line) => lines.push(line) });

    runWithTenant(acme, () => {
      log.info("inside");
    });
    const inside = JSON.parse(lines[0]!) as LogRecord;
    expect(inside.context?.tenantId).toBe("acme");

    const explicitLines: string[] = [];
    const explicit = createLogger({
      context: { tenantId: "explicit" },
      sink: (line) => explicitLines.push(line),
    });
    runWithTenant(acme, () => {
      explicit.info("kept");
    });
    const kept = JSON.parse(explicitLines[0]!) as LogRecord;
    expect(kept.context?.tenantId).toBe("explicit");

    const outsideLines: string[] = [];
    createLogger({ sink: (line) => outsideLines.push(line) }).info("outside");
    const outside = JSON.parse(outsideLines[0]!) as LogRecord;
    expect(outside.context?.tenantId).toBeUndefined();
    expect(outside.context).toBeUndefined();
  });

  it("scopes idempotency keys by ambient tenant unless tenantId is explicit", async () => {
    const store = createMemoryIdempotencyStore();
    const guard = createIdempotencyGuard(store);
    let calls = 0;
    const fn = async () => {
      calls += 1;
      return calls;
    };

    const firstA = await runWithTenant(acme, () => guard.run("pay-1", fn));
    const firstB = await runWithTenant(beta, () => guard.run("pay-1", fn));
    const replayA = await runWithTenant(acme, () => guard.run("pay-1", fn));
    expect(firstA).toBe(1);
    expect(firstB).toBe(2);
    expect(replayA).toBe(1);
    expect(calls).toBe(2);

    let scopedCalls = 0;
    const scopedFn = async () => {
      scopedCalls += 1;
      return scopedCalls;
    };
    const requestHash = "hash-1";
    const firstExplicit = await runWithTenant(acme, () =>
      guard.runScoped({
        scope: { scope: "pay", tenantId: "override" },
        key: "k",
        requestHash,
        fn: scopedFn,
      }),
    );
    const replayExplicit = await runWithTenant(beta, () =>
      guard.runScoped({
        scope: { scope: "pay", tenantId: "override" },
        key: "k",
        requestHash,
        fn: scopedFn,
      }),
    );
    expect(firstExplicit).toBe(1);
    expect(replayExplicit).toBe(1);
    expect(scopedCalls).toBe(1);
  });
});
