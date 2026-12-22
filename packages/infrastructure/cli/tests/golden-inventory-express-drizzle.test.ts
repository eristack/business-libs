import { describe, expect, it } from "vitest";
import { compose, fileList, serializeTree } from "../src/core/compose.js";
import { resolveOrThrow } from "../src/core/resolve.js";
import { loadTemplateLayers } from "../src/node/templates.js";
import { loadFixtureStandards, resolveExample } from "./helpers.js";

function composeInventoryExpressDrizzle(costing = "fifo") {
  const { decisions, standards } = loadFixtureStandards();
  const answers = {
    ...resolveExample(decisions, "minimal-api-express-drizzle"),
    modules: ["documents", "inventory"],
    costing,
  };
  const resolved = resolveOrThrow(answers, decisions, standards);
  const layers = loadTemplateLayers(resolved.layers, resolved.answers);
  return {
    resolved,
    tree: compose({ blueprint: resolved.blueprint, layers }),
  };
}

describe("golden inventory express drizzle", () => {
  it("maps modules documents+inventory onto Express Drizzle stock files", () => {
    const { resolved, tree } = composeInventoryExpressDrizzle("fifo");
    expect(resolved.layers).toEqual([
      "base",
      "http-express",
      "orm-drizzle",
      "module-documents",
      "module-inventory",
      "deploy-node",
    ]);
    const files = fileList(tree);
    expect(files).toContain("packages/domain/src/inventory.ts");
    expect(files).toContain("packages/db/src/inventory.ts");
    expect(tree["packages/db/src/schema.ts"]).toContain("createHashChainedLedgerTables");
    expect(tree["packages/db/src/schema.ts"]).toContain("createValuationLayerTables");
    expect(tree["packages/db/src/schema.ts"]).toContain("inv_items");
    expect(tree["packages/db/src/schema.ts"]).toContain('sqliteText("id").primaryKey()');
    expect(tree["apps/api/src/inventory-http.ts"]).toContain('"/inventory/receipts"');
    expect(tree["apps/api/src/inventory-http.ts"]).toContain('"/inventory/issues"');
    expect(tree["apps/api/src/inventory-http.ts"]).toContain("Idempotency-Key");
    expect(tree["apps/api/src/inventory-http.ts"]).toContain("/inventory/on-hand");
    expect(tree["apps/api/src/inventory-http.ts"]).toContain("/inventory/valuation");
    expect(tree["apps/api/src/inventory-http.ts"]).toContain("/inventory/verify");
    expect(tree["packages/domain/src/inventory.ts"]).toContain('COSTING_METHOD = "fifo"');
    expect(tree["packages/domain/src/inventory.ts"]).toContain("locationIdFromParts");
    expect(tree["packages/domain/src/inventory.ts"]).toContain("convertUom");
    expect(tree["AGENTS.md"]).toContain(
      "pnpm exec intent load @eristack/business#stock-movement-core",
    );
    const joined = Object.values(tree).join("\n");
    expect(joined).not.toContain("createMemoryLedgerStore");
    expect(joined).not.toContain("createMemoryLayerStore");
    expect(joined).not.toMatch(/unitCost:\s*5[^\d".]/);
  });

  it("interpolates the movingAverage costing answer", () => {
    const { tree } = composeInventoryExpressDrizzle("movingAverage");
    expect(tree["packages/domain/src/inventory.ts"]).toContain(
      'COSTING_METHOD = "movingAverage"',
    );
  });

  it("is byte-identical across two compose runs", () => {
    expect(serializeTree(composeInventoryExpressDrizzle().tree)).toBe(
      serializeTree(composeInventoryExpressDrizzle().tree),
    );
  });
});
