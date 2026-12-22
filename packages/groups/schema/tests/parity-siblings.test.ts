import { describe, expect, it } from "vitest";
import type { TableSetIR } from "../src/db/ir.js";
import { paritySiblings } from "../src/parity-siblings.js";

const set = (area: string, ...keys: string[]): TableSetIR =>
  ({
    schemaVersion: 1,
    area,
    naming: { mode: "fixed" },
    tables: Object.fromEntries(keys.map((k) => [k, {}])),
  }) as unknown as TableSetIR;

describe("paritySiblings", () => {
  const sets = [
    set("combined", "refreshTokens", "credentials"),
    set("refresh", "refreshTokens"),
    set("credentials", "credentials"),
    set("oauth", "pendingLogins"),
  ];
  const names = ["a", "b", "c", "d"];

  it("drops sets that repeat a table of the own set", () => {
    expect(paritySiblings(sets, names, 0).map((s) => s.set.area)).toEqual(["oauth"]);
  });

  it("keeps one of several overlapping sets", () => {
    expect(paritySiblings(sets, names, 3).map((s) => s.set.area)).toEqual(["combined"]);
  });

  it("keeps unrelated sets and their model names", () => {
    expect(paritySiblings(sets, names, 1).map((s) => [s.set.area, s.modelNames])).toEqual([
      ["credentials", "c"],
      ["oauth", "d"],
    ]);
  });
});
