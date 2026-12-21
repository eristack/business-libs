import { readFileSync, writeFileSync, existsSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { loadSchemaConfig } from "../../src/db/config-load.js";
import { loadDefinitionIr } from "../../src/db/definition-load.js";
import { describeTable } from "../../src/db/describe.js";
import { runCheck, runGenerate } from "../../src/db/generate-runner.js";
import { comparePostgresSchemas } from "../../src/db/parity/compare-postgres.js";
import { discoverSchemaConfigPaths } from "../../src/db/workspace.js";

const here = path.dirname(fileURLToPath(import.meta.url));
const fixtureRoot = path.join(here, "../fixtures/cli-project");
const workspaceRoot = path.join(here, "../fixtures/cli-workspace");

describe("eristack-schema programmatic API", () => {
  it("generate ensures expected outputs exist", async () => {
    await runGenerate({ cwd: fixtureRoot });
    const drizzleOut = path.join(fixtureRoot, "src/generated/drizzle/tables.generated.ts");
    expect(existsSync(drizzleOut)).toBe(true);
  });

  it("second generate is a no-op", async () => {
    const second = await runGenerate({ cwd: fixtureRoot });
    expect(second.written).toEqual([]);
  });

  it("check passes on committed outputs", async () => {
    const report = await runCheck({ cwd: fixtureRoot });
    expect(report.ok).toBe(true);
  });

  it("check fails after editing a generated file", async () => {
    const target = path.join(fixtureRoot, "prisma/widgets.postgresql.prisma");
    const before = readFileSync(target, "utf8");
    writeFileSync(target, `${before}\n`, "utf8");
    try {
      const report = await runCheck({ cwd: fixtureRoot });
      expect(report.ok).toBe(false);
      expect(report.mismatches.some((m) => m.path === target)).toBe(true);
    } finally {
      writeFileSync(target, before, "utf8");
    }
  });

  it("workspace discovery finds two configs", () => {
    const paths = discoverSchemaConfigPaths(workspaceRoot);
    expect(paths).toHaveLength(2);
    expect(paths.some((p) => p.includes("pkg-a"))).toBe(true);
    expect(paths.some((p) => p.includes("pkg-b"))).toBe(true);
  });

  it("bad config path errors clearly", async () => {
    await expect(loadSchemaConfig({ cwd: fixtureRoot, configPath: "./nope.mjs" })).rejects.toThrow(
      /not found/i,
    );
  });

  it("describe output via loadDefinitionIr", async () => {
    const def = path.join(fixtureRoot, "src/schema/widgets.schema.ts");
    const ir = await loadDefinitionIr(def);
    const text = describeTable(ir.tables.catalog!);
    expect(text).toContain("demo_widgets");
    expect(text).toContain("sku");
  });

  it.skipIf(!process.env.ERISTACK_PRISMA_TEST_PG_URL)(
    "parity passes for fixture widgets on postgres",
    async () => {
      const def = path.join(fixtureRoot, "src/schema/widgets.schema.ts");
      const ir = await loadDefinitionIr(def);
      const stubs = path.join(here, "../stubs");
      const report = await comparePostgresSchemas({
        url: process.env.ERISTACK_PRISMA_TEST_PG_URL!,
        tables: ir,
        modelNames: { catalog: "CliWidgetsCatalog" },
        idColumn: { module: path.join(stubs, "entity-id-drizzle.ts"), name: "entityIdColumn" },
        moneyAmountColumn: { module: path.join(stubs, "money-drizzle.ts"), name: "moneyAmountColumn" },
      });
      expect(report.ok).toBe(true);
    },
    60_000,
  );
});

describe("parity without database", () => {
  it("comparePostgresSchemas is importable when pg URL unset", () => {
    expect(typeof comparePostgresSchemas).toBe("function");
  });
});