import { describe, expect, it } from "vitest";
import { compose, fileList } from "../src/core/compose.js";
import { resolveOrThrow } from "../src/core/resolve.js";
import { loadTemplateLayers } from "../src/node/templates.js";
import { loadFixtureStandards, resolveExample } from "./helpers.js";

describe("golden qa react express drizzle", () => {
  it("adds defineQaConfig, loginSetup, crawl, qa.yml, and qa/.auth gitignore", () => {
    const { decisions, standards } = loadFixtureStandards();
    const answers = {
      ...resolveExample(decisions, "minimal-api-express-drizzle"),
      frontend: "react",
      qa: "playwright",
    };
    const resolved = resolveOrThrow(answers, decisions, standards);
    const tree = compose({
      blueprint: resolved.blueprint,
      layers: loadTemplateLayers(resolved.layers, resolved.answers),
    });
    const files = fileList(tree);
    expect(resolved.layers).toContain("frontend-react");
    expect(resolved.layers).toContain("qa");
    expect(files).toContain("apps/web/playwright.config.ts");
    expect(files).toContain("apps/web/qa/auth.setup.ts");
    expect(files).toContain("apps/web/qa/crawl.spec.ts");
    expect(files).toContain(".github/workflows/qa.yml");
    expect(tree["apps/web/playwright.config.ts"]).toContain("defineQaConfig");
    expect(tree["apps/web/qa/auth.setup.ts"]).toContain("loginSetup");
    expect(tree["apps/web/qa/crawl.spec.ts"]).toContain("crawl(page");
    expect(tree[".gitignore"]).toContain("qa/.auth/");
    expect(tree[".env.example"]).toContain("QA_BASE_URL=");
    expect(tree[".env.example"]).toContain("QA_USER=");
    expect(tree[".env.example"]).toContain("QA_PASSWORD=");
    expect(tree["apps/web/package.json"]).toContain("@eristack/qa");
    expect(tree["AGENTS.md"]).toContain(
      "pnpm exec intent load @eristack/qa#qa-setup",
    );
    expect(tree["eristack.json"]).toContain('"qa": "playwright"');
  });
});
