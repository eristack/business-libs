import { describe, expect, it } from "vitest";
import { compose, fileList } from "../src/core/compose.js";
import { resolveOrThrow } from "../src/core/resolve.js";
import { loadTemplateLayers } from "../src/node/templates.js";
import { loadFixtureStandards, resolveExample } from "./helpers.js";

function composePrisma(answers: Record<string, unknown>) {
  const { decisions, standards } = loadFixtureStandards();
  const resolved = resolveOrThrow(
    resolveExample(
      {
        ...decisions,
        examples: [
          ...decisions.examples,
          { id: "tmp", title: "tmp", answers, expect: { ok: true } },
        ],
      },
      "tmp",
    ),
    decisions,
    standards,
  );
  const layers = loadTemplateLayers(resolved.layers, resolved.answers);
  return {
    resolved,
    tree: compose({ blueprint: resolved.blueprint, layers }),
  };
}

const prismaAnswers = {
  archetype: "custom",
  http: "express",
  orm: "prisma",
  sibling: "none",
  tenancy: "single",
  gateway: "none",
  frontend: "api-only",
  buildOrder: "backend-first",
  modules: ["documents"],
  signIn: [],
  authorization: "rbac",
  deploy: "node",
  project: {
    name: "p2-prisma",
    scope: null,
    extraLocales: [],
    gitInit: false,
    install: false,
  },
};

describe("golden express prisma", () => {
  it("includes Prisma boot, fragment sync, and Express Prisma stores", () => {
    const { resolved, tree } = composePrisma(prismaAnswers);
    expect(resolved.layers).toEqual([
      "base",
      "http-express",
      "orm-prisma",
      "module-documents",
      "deploy-node",
    ]);
    const files = fileList(tree);
    expect(files).toContain("packages/db/src/client.ts");
    expect(files).toContain("packages/db/scripts/prepare-prisma.mjs");
    expect(files).toContain("packages/db/scripts/migrate.mjs");
    expect(tree["packages/db/src/client.ts"]).toContain("openPrisma");
    expect(tree["apps/api/src/app.ts"]).toContain("createPrismaCredentialStore");
    expect(tree["apps/api/src/app.ts"]).toContain("executePrismaList");
    expect(tree["packages/db/scripts/migrate.mjs"]).toContain('"diff"');
    expect(tree["packages/db/scripts/migrate.mjs"]).toContain("--from-empty");
    expect(tree["packages/db/scripts/migrate.mjs"]).not.toContain("migrate reset");
    expect(tree["packages/db/scripts/migrate.mjs"]).not.toContain(
      "accept-data-loss",
    );
    expect(tree["AGENTS.md"]).toContain(
      "pnpm exec intent load @eristack/prisma#prisma-core",
    );
  });

  it("adds the Prisma sibling probe when drizzle is primary", () => {
    const { resolved, tree } = composePrisma({
      ...prismaAnswers,
      orm: "drizzle",
      sibling: "other",
      project: { ...prismaAnswers.project, name: "p2-sibling" },
    });
    expect(resolved.layers).toContain("orm-drizzle");
    expect(resolved.layers).toContain("orm-prisma-sibling");
    expect(tree["packages/db/src/sibling-prisma.ts"]).toContain("openPrisma");
    expect(tree["packages/db/src/client.ts"]).toContain("openDrizzle");
  });
});
