import { describe, expect, it } from "vitest";
import { compose, fileList, serializeTree } from "../src/core/compose.js";
import { resolveOrThrow } from "../src/core/resolve.js";
import { applyWorkspaceLinks } from "../src/node/link-workspace.js";
import { loadTemplateLayers } from "../src/node/templates.js";
import { loadFixtureStandards, resolveExample } from "./helpers.js";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(here, "../../../..");

function composeMinimalExpressDrizzle() {
  const { decisions, standards } = loadFixtureStandards();
  const answers = resolveExample(decisions, "minimal-api-express-drizzle");
  const resolved = resolveOrThrow(answers, decisions, standards);
  const layers = loadTemplateLayers(resolved.layers, resolved.answers);
  return {
    resolved,
    tree: compose({ blueprint: resolved.blueprint, layers }),
  };
}

describe("golden express drizzle", () => {
  it("includes Express, Drizzle, and deploy-node files for minimal answers", () => {
    const { resolved, tree } = composeMinimalExpressDrizzle();
    expect(resolved.layers).toEqual([
      "base",
      "http-express",
      "orm-drizzle",
      "module-documents",
      "deploy-node",
    ]);
    const files = fileList(tree);
    expect(files).toContain("apps/api/src/main.ts");
    expect(files).toContain("apps/api/src/boot.ts");
    expect(files).toContain("apps/api/src/app.ts");
    expect(files).toContain("apps/api/api/index.ts");
    expect(files).toContain("apps/api/src/errors.ts");
    expect(files).toContain("packages/db/src/client.ts");
    expect(files).toContain("packages/db/src/schema.ts");
    expect(files).toContain("packages/db/drizzle.config.ts");
    expect(files).toContain("packages/db/schema/app.schema.ts");
    expect(tree["apps/web"]).toBeUndefined();
    expect(tree["packages/db/src/client.ts"]).toContain("openDrizzle");
    expect(tree["packages/db/src/schema.ts"]).toContain("createCredentialsTable");
    expect(tree["packages/db/src/schema.ts"]).toContain("createIdempotencyTables");
    expect(tree["packages/db/src/schema.ts"]).toContain("entityIdColumn");
    expect(tree["apps/api/src/app.ts"]).toContain("wrapIdempotentHandler");
    expect(tree["apps/api/src/app.ts"]).toContain("executeDrizzleList");
    expect(tree["packages/db/src/documents.ts"]).toContain('type: "money"');
    expect(tree["packages/db/src/documents.ts"]).toContain('type: "decimal"');
    expect(tree["apps/api/src/errors.ts"]).toContain("versionConflict");
    expect(tree["apps/api/src/errors.ts"]).toContain("BUSINESS_POLICY_DENIED");
    expect(tree["AGENTS.md"]).toContain(
      "pnpm exec intent load @eristack/drizzle#drizzle-core",
    );
    const joined = Object.values(tree).join("\n");
    expect(joined).not.toContain("createMemory");
    expect(joined).not.toMatch(/JWT_ACCESS_SECRET\s*\?\?/);
  });

  it("is byte-identical across two compose runs", () => {
    expect(serializeTree(composeMinimalExpressDrizzle().tree)).toBe(
      serializeTree(composeMinimalExpressDrizzle().tree),
    );
  });

  it("composes tenancy and gateway-vercel layers for offered answers", () => {
    const { decisions, standards } = loadFixtureStandards();
    const answers = {
      ...resolveExample(decisions, "minimal-api-express-drizzle"),
      tenancy: "schema-per-tenant",
      gateway: "vercel",
      deploy: "vercel",
    };
    const resolved = resolveOrThrow(answers, decisions, standards);
    const layers = loadTemplateLayers(resolved.layers, resolved.answers);
    const tree = compose({ blueprint: resolved.blueprint, layers });
    const files = fileList(tree);
    expect(resolved.layers).toContain("tenancy");
    expect(resolved.layers).toContain("gateway-vercel");
    expect(files).toContain("packages/db/src/tenancy.ts");
    expect(files).toContain("apps/api/src/operator.ts");
    expect(files).toContain("apps/gateway/src/main.ts");
    expect(tree["apps/api/src/app.ts"]).toContain("tenancyMiddleware");
    expect(tree["apps/api/src/app.ts"]).toContain("requireOperator");
    expect(tree["apps/api/src/boot.ts"]).toContain("bootTenancy");
    expect(tree["apps/gateway/src/gateway.ts"]).toContain("createTenantGateway");
    expect(tree["AGENTS.md"]).toContain(
      "pnpm exec intent load @eristack/runtime#tenancy-core",
    );
  });

  it("rewrites @eristack deps to workspace links when asked", () => {
    const { tree } = composeMinimalExpressDrizzle();
    const linked = applyWorkspaceLinks(tree, repoRoot);
    const apiPkg = JSON.parse(linked["apps/api/package.json"] ?? "{}") as {
      dependencies: Record<string, string>;
    };
    expect(apiPkg.dependencies["@eristack/runtime"]).toMatch(
      /^link:.*\/packages\/groups\/runtime$/,
    );
    expect(apiPkg.dependencies["express"]).not.toMatch(/^link:/);
  });
});
