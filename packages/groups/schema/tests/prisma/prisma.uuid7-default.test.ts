import { describe, expect, it } from "vitest";
import { generatePrismaFragment } from "../../src/db/prisma/index.js";
import { defineTable, normalizeTableSet, id, text } from "../../src/db/index.js";
import { composeAndValidateFragment } from "./helpers.js";
import { prismaMigrateDiffScript } from "../../src/db/parity/prisma-cli.js";

describe("prisma id @default(uuid(7))", () => {
  const ir = normalizeTableSet({
    area: "demo",
    prefix: { param: "prefix", default: "demo" },
    tables: {
      rows: defineTable({
        name: "demo_rows",
        columns: { id: id().primaryKey(), label: text() },
      }),
    },
  });

  it("emits client-side uuid(7) on primary id columns", () => {
    const text = generatePrismaFragment(ir, { provider: "sqlite" });
    expect(text).toContain("id String @id @default(uuid(7))");
  });

  it("validates under prisma 7", () => {
    const fragment = generatePrismaFragment(ir, { provider: "sqlite" });
    composeAndValidateFragment(fragment, "sqlite", "file:./uuid7-placeholder.sqlite");
  });

  it("does not change sqlite migrate-diff DDL", () => {
    const withDefault = generatePrismaFragment(ir, { provider: "sqlite" });
    const withoutDefault = withDefault.replace(" @default(uuid(7))", "");
    const ddlA = prismaMigrateDiffScript(withDefault, "sqlite", "file:./a.sqlite");
    const ddlB = prismaMigrateDiffScript(withoutDefault, "sqlite", "file:./b.sqlite");
    expect(ddlA).toBe(ddlB);
  });
});