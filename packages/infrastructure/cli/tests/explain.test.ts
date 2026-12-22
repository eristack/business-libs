import { describe, expect, it } from "vitest";
import { CliError } from "../src/core/errors.js";
import { explainId } from "../src/core/explain.js";
import { loadFixtureStandards } from "./helpers.js";

describe("explain", () => {
  const { decisions, standards } = loadFixtureStandards();

  it("explains multi-currency as the money standard", () => {
    const result = explainId("multi-currency", decisions, standards);
    expect(result.id).toBe("multi-currency-money");
    expect(result.kind).toBe("standard");
    expect(result.skills).toContain("@eristack/primitives#money-amounts");
    expect(result.intent[0]).toContain("pnpm exec intent load");
  });

  it("explains a decision option, a layer, and an error code", () => {
    expect(explainId("http:express", decisions, standards).kind).toBe("option");
    expect(explainId("http-express", decisions, standards).kind).toBe("layer");
    expect(explainId("CONSTRAINT_VIOLATED", decisions, standards).kind).toBe("error");
  });

  it("returns EXPLAIN_UNKNOWN with close matches", () => {
    try {
      explainId("multi-currancy", decisions, standards);
      throw new Error("expected EXPLAIN_UNKNOWN");
    } catch (error) {
      expect(error).toBeInstanceOf(CliError);
      const cli = error as CliError;
      expect(cli.code).toBe("EXPLAIN_UNKNOWN");
      expect(cli.reason).toContain("multi-currency-money");
    }
  });
});
