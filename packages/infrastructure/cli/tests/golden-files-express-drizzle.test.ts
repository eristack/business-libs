import { describe, expect, it } from "vitest";
import { compose, fileList, serializeTree } from "../src/core/compose.js";
import { resolveOrThrow } from "../src/core/resolve.js";
import { loadTemplateLayers } from "../src/node/templates.js";
import { loadFixtureStandards, resolveExample } from "./helpers.js";

function composeFilesExpressDrizzle() {
  const { decisions, standards } = loadFixtureStandards();
  const answers = {
    ...resolveExample(decisions, "minimal-api-express-drizzle"),
    modules: ["documents", "files"],
  };
  const resolved = resolveOrThrow(answers, decisions, standards);
  const layers = loadTemplateLayers(resolved.layers, resolved.answers);
  return {
    resolved,
    tree: compose({ blueprint: resolved.blueprint, layers }),
  };
}

describe("golden files express drizzle", () => {
  it("maps modules documents+files onto Express Drizzle file-manager files", () => {
    const { resolved, tree } = composeFilesExpressDrizzle();
    expect(resolved.layers).toEqual([
      "base",
      "http-express",
      "orm-drizzle",
      "module-documents",
      "module-files",
      "deploy-node",
    ]);
    const files = fileList(tree);
    expect(files).toContain("packages/domain/src/files.ts");
    expect(tree["packages/db/src/schema.ts"]).toContain("createFileManagerTables");
    expect(tree["packages/db/schema/app.schema.ts"]).toContain("attachmentRef");
    expect(tree["apps/api/src/files-http.ts"]).toContain("createMemoryStorageDriver");
    expect(tree["apps/api/src/files-http.ts"]).toContain("createStubPdfDriver");
    expect(tree["apps/api/src/files-http.ts"]).toContain("createPdfRenderer");
    expect(tree["apps/api/src/files-http.ts"]).toContain("/documents/export.csv");
    expect(tree["apps/api/src/files-http.ts"]).toContain("/documents/:id/pdf");
    expect(tree["apps/api/src/files-http.ts"]).toContain("workbookFromRows");
    expect(tree["AGENTS.md"]).toContain(
      "pnpm exec intent load @eristack/files#file-manager-core",
    );
    const joined = Object.values(tree).join("\n");
    expect(joined).not.toContain("createMemoryFileRecordStore");
    expect(joined).not.toMatch(/unitPrice:\s*19\.99/);
  });

  it("is byte-identical across two compose runs", () => {
    expect(serializeTree(composeFilesExpressDrizzle().tree)).toBe(
      serializeTree(composeFilesExpressDrizzle().tree),
    );
  });
});
