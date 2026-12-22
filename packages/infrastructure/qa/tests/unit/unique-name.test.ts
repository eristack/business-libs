import { describe, expect, it } from "vitest";
import { uniqueName } from "../../src/playwright/unique-name.js";

describe("uniqueName", () => {
  it("returns prefix qa-<4 hex>-<n> and increments the counter", () => {
    const first = uniqueName("Customer");
    const second = uniqueName("Customer");
    expect(first).toMatch(/^Customer qa-[0-9a-f]{4}-\d+$/);
    expect(second).toMatch(/^Customer qa-[0-9a-f]{4}-\d+$/);
    const firstN = Number(first.split("-").at(-1));
    const secondN = Number(second.split("-").at(-1));
    expect(secondN).toBe(firstN + 1);
    expect(first.split("-")[1]).toBe(second.split("-")[1]);
  });
});
