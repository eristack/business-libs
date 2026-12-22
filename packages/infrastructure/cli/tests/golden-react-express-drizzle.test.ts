import { describe, expect, it } from "vitest";
import { compose, fileList } from "../src/core/compose.js";
import { resolveOrThrow } from "../src/core/resolve.js";
import { loadTemplateLayers } from "../src/node/templates.js";
import { loadFixtureStandards, resolveExample } from "./helpers.js";

describe("golden react express drizzle", () => {
  it("adds apps/web, tokens, and data-grid URL sync without the QA layer", () => {
    const { decisions, standards } = loadFixtureStandards();
    const answers = {
      ...resolveExample(decisions, "minimal-api-express-drizzle"),
      frontend: "react",
    };
    const resolved = resolveOrThrow(answers, decisions, standards);
    const tree = compose({
      blueprint: resolved.blueprint,
      layers: loadTemplateLayers(resolved.layers, resolved.answers),
    });
    const files = fileList(tree);
    expect(resolved.layers).toContain("frontend-react");
    expect(resolved.layers).not.toContain("qa");
    expect(files).toContain("apps/web/src/main.tsx");
    expect(files).toContain("apps/web/src/router.tsx");
    expect(files).not.toContain("apps/web/qa/crawl.spec.ts");
    expect(files).not.toContain("apps/web/playwright.config.ts");
    expect(tree["apps/web/src/router.tsx"]).toContain("validateSearch");
    expect(tree["apps/web/src/pages/documents-list.tsx"]).toContain("useDataGridList");
    expect(tree["apps/web/src/pages/document-new.tsx"]).toContain("useLineGridRecalc");
    expect(tree["apps/web/src/index.css"]).toContain("@eristack/ui/design-system/tokens.css");
    expect(tree["apps/web/src/api.ts"]).toContain("authClient.refresh");
    expect(tree["apps/api/src/app.ts"]).toContain("applyBrowserCors");
    expect(tree["apps/web/src/pages/document-new.tsx"]).not.toMatch(/Number\(/);
    expect(tree["AGENTS.md"]).not.toContain(
      "pnpm exec intent load @eristack/qa#qa-setup",
    );
  });
});
