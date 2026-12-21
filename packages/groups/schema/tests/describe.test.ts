import { describe, expect, it } from "vitest";
import { defineTable, describeTable, id, normalizeTable, text } from "../src/db/index.js";

describe("describeTable", () => {
  it("renders multi-line summary", () => {
    const ir = normalizeTable(
      defineTable({
        name: "items",
        description: "demo",
        columns: { id: id().primaryKey(), name: text({ maxLength: 8 }) },
      }),
    );
    const s = describeTable(ir);
    expect(s).toContain("Table items");
    expect(s).toContain("demo");
    expect(s).toContain("Primary key");
    expect(s).toContain("name:");
  });
});