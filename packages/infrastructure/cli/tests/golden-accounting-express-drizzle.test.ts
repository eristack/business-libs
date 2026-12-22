import { describe, expect, it } from "vitest";
import { compose, fileList, serializeTree } from "../src/core/compose.js";
import { resolveOrThrow } from "../src/core/resolve.js";
import { loadTemplateLayers } from "../src/node/templates.js";
import { loadFixtureStandards, resolveExample } from "./helpers.js";

function composeAccountingExpressDrizzle() {
  const { decisions, standards } = loadFixtureStandards();
  const answers = {
    ...resolveExample(decisions, "minimal-api-express-drizzle"),
    modules: ["documents", "accounting"],
  };
  const resolved = resolveOrThrow(answers, decisions, standards);
  const layers = loadTemplateLayers(resolved.layers, resolved.answers);
  return {
    resolved,
    tree: compose({ blueprint: resolved.blueprint, layers }),
  };
}

describe("golden accounting express drizzle", () => {
  it("maps modules documents+accounting onto Express Drizzle ledger files", () => {
    const { resolved, tree } = composeAccountingExpressDrizzle();
    expect(resolved.layers).toEqual([
      "base",
      "http-express",
      "orm-drizzle",
      "module-documents",
      "module-accounting",
      "deploy-node",
    ]);
    const files = fileList(tree);
    expect(files).toContain("packages/domain/src/accounting.ts");
    expect(files).toContain("packages/db/src/accounting.ts");
    expect(tree["packages/db/src/schema.ts"]).toContain("createHashChainedLedgerTables");
    expect(tree["packages/db/src/schema.ts"]).toContain("gl_accounts");
    expect(tree["packages/db/src/schema.ts"]).toContain('sqliteText("id").primaryKey()');
    expect(tree["apps/api/src/accounting-http.ts"]).toContain('"/documents/:id/post"');
    expect(tree["apps/api/src/accounting-http.ts"]).toContain("Idempotency-Key");
    expect(tree["apps/api/src/accounting-http.ts"]).toContain("expectedVersion");
    expect(tree["apps/api/src/accounting-http.ts"]).toContain("/ledger/accounts/:id/snapshot");
    expect(tree["apps/api/src/accounting-http.ts"]).toContain("/ledger/verify");
    expect(tree["apps/api/src/accounting-http.ts"]).toContain("assertPostingPeriodOpen");
    expect(tree["packages/domain/src/accounting.ts"]).toContain("assertPeriodOpen");
    expect(tree["packages/domain/src/accounting.ts"]).toContain("buildBalancedPostingPair");
    expect(tree["packages/domain/src/accounting.ts"]).toContain("Money.sum");
    expect(tree["AGENTS.md"]).toContain(
      "pnpm exec intent load @eristack/business#financial-ledger-core",
    );
    const joined = Object.values(tree).join("\n");
    expect(joined).not.toContain("createMemoryLedgerStore");
    expect(joined).not.toMatch(/unitPrice:\s*19\.99/);
  });

  it("is byte-identical across two compose runs", () => {
    expect(serializeTree(composeAccountingExpressDrizzle().tree)).toBe(
      serializeTree(composeAccountingExpressDrizzle().tree),
    );
  });
});
