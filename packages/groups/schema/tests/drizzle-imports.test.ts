import { describe, expect, it } from "vitest";
import {
  drizzleEmitImportModule,
  isPathModuleSpecifier,
  resolveConfigModulePath,
} from "../src/db/import-specifier.js";
import { generateDrizzleModule } from "../src/db/drizzle/generate-module.js";
import {
  defineTable,
  defineTableSet,
  id,
  normalizeTableSet,
  text,
  timestamp,
} from "../src/db/index.js";

describe("import specifiers", () => {
  it("treats only relative/absolute paths as filesystem paths", () => {
    expect(isPathModuleSpecifier("./foo.ts")).toBe(true);
    expect(isPathModuleSpecifier("../bar.js")).toBe(true);
    expect(isPathModuleSpecifier("@eristack/primitives/entity-id/drizzle")).toBe(false);
    expect(isPathModuleSpecifier("drizzle-orm/pg-core")).toBe(false);
  });

  it("emits npm idColumn module verbatim in generated drizzle", () => {
    const set = normalizeTableSet(
      defineTableSet({
        area: "demo",
        prefix: { param: "prefix", default: "demo" },
        tables: {
          rows: defineTable({
            name: "demo_rows",
            columns: {
              id: id().primaryKey(),
              label: text({ maxLength: 64 }),
            },
          }),
        },
      }),
    );
    const out = generateDrizzleModule(set, {
      dialects: ["sqlite"],
      idColumn: { module: "@eristack/primitives/entity-id/drizzle", name: "entityIdColumn" },
    });
    expect(out).toContain('from "@eristack/primitives/entity-id/drizzle"');
    expect(out).not.toContain("../primitives");
  });

  it("default id column does not import primitives", () => {
    const set = normalizeTableSet(
      defineTableSet({
        area: "demo",
        prefix: { param: "prefix", default: "demo" },
        tables: {
          rows: defineTable({
            name: "demo_rows",
            columns: { id: id().primaryKey() },
          }),
        },
      }),
    );
    const out = generateDrizzleModule(set, { dialects: ["sqlite"] });
    expect(out).not.toContain("@eristack/primitives");
    expect(out).toContain("__eristackGenerateUuidV7");
  });

  it("sqlite iso timestamps do not import unused integer", () => {
    const set = normalizeTableSet(
      defineTableSet({
        area: "labels",
        prefix: { param: "prefix", default: "labels" },
        tables: {
          rows: defineTable({
            name: "labels_rows",
            columns: {
              code: text({ maxLength: 16 }).primaryKey(),
              updatedAt: timestamp({ mode: "iso" }).nullable(),
            },
          }),
        },
      }),
    );
    const out = generateDrizzleModule(set, { dialects: ["sqlite"] });
    const sqliteImport = out.match(/import \{[\s\S]*?\} from "drizzle-orm\/sqlite-core";/);
    expect(sqliteImport).toBeTruthy();
    expect(sqliteImport![0]).not.toMatch(/integer as sqliteInteger/);
    expect(sqliteImport![0]).toMatch(/text as sqliteText/);
  });

  it("relativizes only path specifiers for drizzle output", () => {
    const resolved = resolveConfigModulePath("/pkg", "./stubs/entity-id.ts");
    expect(resolved).toBe("/pkg/stubs/entity-id.ts");
    const emitted = drizzleEmitImportModule("/pkg/src/out.ts", resolved);
    expect(emitted).toMatch(/^\.\.\//);
    expect(drizzleEmitImportModule("/pkg/src/out.ts", "@eristack/primitives/money/drizzle")).toBe(
      "@eristack/primitives/money/drizzle",
    );
  });
});