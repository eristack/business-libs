import { describe, expect, it } from "vitest";
import { compose, fileList } from "../src/core/compose.js";
import { resolveOrThrow } from "../src/core/resolve.js";
import { loadTemplateLayers } from "../src/node/templates.js";
import { loadFixtureStandards, resolveExample } from "./helpers.js";

describe("golden react backseat-first", () => {
  it("adds the Backseat switch, IndexedDB engine, and two-currency QA", () => {
    const { decisions, standards } = loadFixtureStandards();
    const answers = {
      ...resolveExample(decisions, "minimal-api-express-drizzle"),
      frontend: "react",
      buildOrder: "backseat-first",
    };
    const resolved = resolveOrThrow(answers, decisions, standards);
    const tree = compose({
      blueprint: resolved.blueprint,
      layers: loadTemplateLayers(resolved.layers, resolved.answers),
    });
    const files = fileList(tree);
    expect(resolved.layers).toContain("buildorder-backseat-first");
    expect(files).toContain("apps/web/src/backseat/engine.ts");
    expect(files).toContain("apps/web/src/data-source.ts");
    expect(tree["apps/web/src/main.tsx"]).toContain("installBackseatFetch");
    expect(tree["apps/web/src/data-source.ts"]).toContain("VITE_DATA_SOURCE");
    expect(tree["apps/web/src/backseat/engine.ts"]).toContain("loadHorizonASeedV1");
    expect(tree["apps/web/src/backseat/engine.ts"]).toContain("createIndexedDbBackseatStore");
    expect(tree["apps/web/src/backseat/documents.ts"]).toContain("DOC-{YYYY}-{SEQ:4}");
    expect(tree["apps/web/qa/create-document.spec.ts"]).toContain("Line 2 currency");
    expect(tree["apps/web/qa/create-document.spec.ts"]).toContain("page.reload");
    expect(tree["apps/web/src/pages/document-new.tsx"]).toContain("Line 2 currency");
    expect(tree["apps/web/package.json"]).toContain("@eristack/backseat");
    expect(tree["AGENTS.md"]).toContain(
      "pnpm exec intent load @eristack/backseat#backseat-core",
    );
  });
});
