import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { compose, fileList, serializeTree } from "../src/core/compose.js";
import { resolveOrThrow } from "../src/core/resolve.js";
import { loadCatalog, loadTemplateLayers } from "../src/node/templates.js";
import { loadFixtureStandards, resolveExample } from "./helpers.js";

const here = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(here, "../../../..");

const GOLDEN_FILES = [
  ".github/workflows/ci.yml",
  ".gitignore",
  "AGENTS.md",
  "apps/api/package.json",
  "eristack.json",
  "locales/en.json",
  "locales/id.json",
  "package.json",
  "packages/contracts/package.json",
  "packages/contracts/src/index.ts",
  "packages/contracts/tsconfig.json",
  "packages/db/package.json",
  "packages/db/schema/.gitkeep",
  "packages/domain/package.json",
  "packages/domain/src/documents.test.ts",
  "packages/domain/src/documents.ts",
  "packages/domain/src/index.ts",
  "packages/domain/tsconfig.json",
  "pnpm-workspace.yaml",
  "tsconfig.base.json",
  "turbo.json",
];

function composeMinimalBase() {
  const { decisions, standards } = loadFixtureStandards();
  const answers = resolveExample(decisions, "minimal-api-express-drizzle");
  const resolved = resolveOrThrow(answers, decisions, standards);
  const layers = loadTemplateLayers(["base", "module-documents"], resolved.answers);
  return compose({ blueprint: resolved.blueprint, layers });
}

describe("golden base", () => {
  it("lists the exact files for minimal answers with base + module-documents", () => {
    const tree = composeMinimalBase();
    expect(fileList(tree)).toEqual(GOLDEN_FILES);
    expect(tree["apps/web"]).toBeUndefined();
    expect(Object.keys(tree).some((file) => file.includes("openDrizzle"))).toBe(
      false,
    );
    const joined = Object.values(tree).join("\n");
    expect(joined).not.toContain("openDrizzle");
    expect(joined).not.toMatch(/from ["']express["']/);
    expect(joined).not.toMatch(/from ["']drizzle-orm["']/);
  });

  it("snapshots eristack.json, AGENTS.md, and documents.ts", () => {
    const tree = composeMinimalBase();
    expect(tree["eristack.json"]).toMatchSnapshot("eristack.json");
    expect(tree["AGENTS.md"]).toMatchSnapshot("AGENTS.md");
    expect(tree["packages/domain/src/documents.ts"]).toMatchSnapshot(
      "documents.ts",
    );
  });

  it("is byte-identical across two compose runs", () => {
    expect(serializeTree(composeMinimalBase())).toBe(
      serializeTree(composeMinimalBase()),
    );
  });

  it("keeps catalog.json as the version source of truth", () => {
    const catalog = loadCatalog();
    const packages = [
      ["packages/groups/access/package.json", "@eristack/access"],
      ["packages/groups/business/package.json", "@eristack/business"],
      ["packages/groups/drizzle/package.json", "@eristack/drizzle"],
      ["packages/groups/files/package.json", "@eristack/files"],
      ["packages/groups/messaging/package.json", "@eristack/messaging"],
      ["packages/groups/payments/package.json", "@eristack/payments"],
      ["packages/groups/primitives/package.json", "@eristack/primitives"],
      ["packages/groups/prisma/package.json", "@eristack/prisma"],
      ["packages/groups/runtime/package.json", "@eristack/runtime"],
      ["packages/groups/schema/package.json", "@eristack/schema"],
      ["packages/groups/ui/package.json", "@eristack/ui"],
      ["packages/infrastructure/backseat/package.json", "@eristack/backseat"],
      [
        "packages/infrastructure/local-monorepo-versioning/package.json",
        "@eristack/local-monorepo-versioning",
      ],
      ["packages/infrastructure/qa/package.json", "@eristack/qa"],
      ["packages/infrastructure/cli/package.json", "@eristack/cli"],
      ["packages/registries/iso-3166/package.json", "@eristack/iso-3166"],
    ] as const;
    for (const [relative, name] of packages) {
      const pkg = JSON.parse(
        readFileSync(path.join(repoRoot, relative), "utf8"),
      ) as { version: string };
      expect(catalog.eristack[name]).toBe(`^${pkg.version}`);
    }
  });

  it("ships a domain test that keeps 19.99 as a string", () => {
    const tree = composeMinimalBase();
    const testFile = tree["packages/domain/src/documents.test.ts"] ?? "";
    expect(testFile).toContain("19.99");
    expect(testFile).toContain("calculateDocumentLine");
    expect(tree["packages/domain/src/documents.ts"]).toContain("calculateLine");
    expect(tree["packages/domain/src/documents.ts"]).toContain("Money.of");
    expect(tree["AGENTS.md"]).toContain(
      "pnpm exec intent load @eristack/business#qups-line",
    );
  });
});
