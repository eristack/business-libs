import { describe, expect, it } from "vitest";
import { PHASE1_NOT_OFFERED } from "../src/core/types.js";
import { resolveAnswers } from "../src/core/resolve.js";
import { loadFixtureStandards, resolveExample } from "./helpers.js";

describe("resolve", () => {
  const { decisions, standards } = loadFixtureStandards();

  it("accepts examples.minimal-api-express-drizzle", () => {
    const example = decisions.examples.find(
      (item) => item.id === "minimal-api-express-drizzle",
    );
    expect(example).toBeDefined();
    const answers = resolveExample(decisions, "minimal-api-express-drizzle");
    const result = resolveAnswers(answers, decisions, standards);
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    for (const layer of example!.expect.layers ?? []) {
      expect(result.layers).toContain(layer);
    }
    for (const omitted of example!.expect.omitted ?? []) {
      expect(result.omitted).toContain(omitted);
    }
    expect(result.layers).toContain("deploy-node");
    expect(result.blueprint.answers.http).toBe("express");
    expect(result.blueprint.answers.orm.primary).toBe("drizzle");
  });

  it("covers examples.full-document-erp-tenancy as not offered in phase 1", () => {
    const example = decisions.examples.find(
      (item) => item.id === "full-document-erp-tenancy",
    );
    expect(example?.expect.ok).toBe(true);
    const answers = resolveExample(decisions, "full-document-erp-tenancy");
    const result = resolveAnswers(answers, decisions, standards);
    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.code).toBe("CONSTRAINT_VIOLATED");
    expect(result.reason).toBe(PHASE1_NOT_OFFERED);
  });

  it("covers examples.nest-prisma-sibling as not offered in phase 1", () => {
    const example = decisions.examples.find(
      (item) => item.id === "nest-prisma-sibling",
    );
    expect(example?.expect.ok).toBe(true);
    const answers = resolveExample(decisions, "nest-prisma-sibling");
    const result = resolveAnswers(answers, decisions, standards);
    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.code).toBe("CONSTRAINT_VIOLATED");
    expect(result.reason).toBe(PHASE1_NOT_OFFERED);
  });

  it("rejects examples.conflict-gateway-without-tenancy", () => {
    const example = decisions.examples.find(
      (item) => item.id === "conflict-gateway-without-tenancy",
    );
    expect(example?.expect.ok).toBe(false);
    const answers = resolveExample(decisions, "conflict-gateway-without-tenancy");
    const result = resolveAnswers(answers, decisions, standards);
    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.code).toBe("CONSTRAINT_VIOLATED");
    expect(result.reason).toBe(example?.expect.reason);
  });

  it("fills YAML defaults when useDefaults is true", () => {
    const answers = resolveExample(decisions, "minimal-api-express-drizzle");
    expect(answers.http).toBe("express");
    const result = resolveAnswers(
      { ...answers, deploy: "vercel" },
      decisions,
      standards,
    );
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.layers).toContain("deploy-vercel");
  });
});
