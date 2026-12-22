import { describe, expect, it } from "vitest";
import { routeShape } from "../../src/playwright/pure/route-shape.js";

describe("routeShape", () => {
  it("replaces numeric, uuid, and long-hex segments with :id", () => {
    expect(routeShape("/items/1.html")).toBe("/items/:id.html");
    expect(routeShape("http://127.0.0.1:4177/items/50")).toBe("/items/:id");
    expect(
      routeShape("/items/550e8400-e29b-41d4-a716-446655440000.html"),
    ).toBe("/items/:id.html");
    expect(routeShape("/files/aabbccddeeff0011")).toBe("/files/:id");
  });

  it("leaves ordinary segments unchanged", () => {
    expect(routeShape("/about.html")).toBe("/about.html");
    expect(routeShape("/")).toBe("/");
  });
});
