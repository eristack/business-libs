import { describe, expect, it } from "vitest";
import { initArgv } from "../src/cli.js";

describe("create-eristack", () => {
  it("delegates to eristack init", () => {
    expect(initArgv(["my-erp", "--yes"])).toEqual(["init", "my-erp", "--yes"]);
    expect(initArgv(["init", "my-erp"])).toEqual(["init", "my-erp"]);
  });
});
