import { describe, expect, it } from "vitest";
import { SCHEMA_PACKAGE } from "../src/index.js";

describe("scaffold", () => {
  it("exposes the package marker", () => {
    expect(SCHEMA_PACKAGE).toBe("@eristack/schema");
  });
});
