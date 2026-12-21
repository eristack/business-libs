import { describe, expect, it } from "vitest";
import { toParityEsm } from "../../src/db/parity/parity-esm.js";

describe("toParityEsm", () => {
  it("strips nested generic $type calls without leaving stray >>", () => {
    const out = toParityEsm(`
export const claims = pgJsonb("claims").$type<Record<string, unknown>>();
export const nested = col.$type<Map<string, Array<Record<string, unknown>>>>();
export type Foo = { x: 1 };
`);
    expect(out).not.toMatch(/>>\(\)/);
    expect(out).toContain('pgJsonb("claims").$type()');
    expect(out).toContain('col.$type()');
    expect(out).not.toContain("export type Foo");
  });
});