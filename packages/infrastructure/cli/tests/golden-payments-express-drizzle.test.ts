import { describe, expect, it } from "vitest";
import { compose, fileList, serializeTree } from "../src/core/compose.js";
import { resolveOrThrow } from "../src/core/resolve.js";
import { loadTemplateLayers } from "../src/node/templates.js";
import { loadFixtureStandards, resolveExample } from "./helpers.js";

function composePaymentsExpressDrizzle() {
  const { decisions, standards } = loadFixtureStandards();
  const answers = {
    ...resolveExample(decisions, "minimal-api-express-drizzle"),
    modules: ["documents", "payments"],
  };
  const resolved = resolveOrThrow(answers, decisions, standards);
  const layers = loadTemplateLayers(resolved.layers, resolved.answers);
  return {
    resolved,
    tree: compose({ blueprint: resolved.blueprint, layers }),
  };
}

describe("golden payments express drizzle", () => {
  it("maps modules documents+payments onto Express Drizzle payment files", () => {
    const { resolved, tree } = composePaymentsExpressDrizzle();
    expect(resolved.layers).toEqual([
      "base",
      "http-express",
      "orm-drizzle",
      "module-documents",
      "module-payments",
      "deploy-node",
    ]);
    const files = fileList(tree);
    expect(files).toContain("packages/domain/src/payments.ts");
    expect(files).toContain("packages/db/src/payments.ts");
    expect(tree["packages/db/src/schema.ts"]).toContain("createPaymentManagerTables");
    expect(tree["packages/db/src/schema.ts"]).toContain("document_settlements");
    expect(tree["apps/api/src/payments-http.ts"]).toContain('"/documents/:id/payments"');
    expect(tree["apps/api/src/payments-http.ts"]).toContain("Idempotency-Key");
    expect(tree["apps/api/src/payments-http.ts"]).toContain("/payments/webhooks/:gateway");
    expect(tree["apps/api/src/payments-http.ts"]).toContain("createStubPaymentDriver");
    expect(tree["apps/api/src/payments-http.ts"]).toContain("handleWebhook");
    expect(tree["packages/domain/src/payments.ts"]).toContain("outstandingByCurrency");
    expect(tree["packages/domain/src/payments.ts"]).toContain("Money.of");
    expect(tree["packages/domain/src/payments.ts"]).not.toMatch(/Number\(/);
    expect(tree["AGENTS.md"]).toContain(
      "pnpm exec intent load @eristack/payments#payment-manager-core",
    );
    const joined = Object.values(tree).join("\n");
    expect(joined).not.toContain("createMemoryPaymentManagerStore");
    expect(joined).not.toMatch(/unitPrice:\s*19\.99/);
  });

  it("is byte-identical across two compose runs", () => {
    expect(serializeTree(composePaymentsExpressDrizzle().tree)).toBe(
      serializeTree(composePaymentsExpressDrizzle().tree),
    );
  });
});
