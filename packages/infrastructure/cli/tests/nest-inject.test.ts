import { describe, expect, it } from "vitest";
import { compose } from "../src/core/compose.js";
import { resolveOrThrow } from "../src/core/resolve.js";
import { loadTemplateLayers } from "../src/node/templates.js";
import { loadFixtureStandards, resolveExample } from "./helpers.js";

function constructorsMissingInject(source: string, file: string): string[] {
  const missing: string[] = [];
  const matches = source.matchAll(/constructor\s*\(([\s\S]*?)\)\s*\{/g);
  for (const match of matches) {
    const params = match[1] ?? "";
    if (!params.trim()) continue;
    const parts = params
      .split(",")
      .map((part) => part.trim())
      .filter(Boolean);
    for (const part of parts) {
      if (!part.includes("@Inject(")) missing.push(`${file}: ${part}`);
    }
  }
  return missing;
}

describe("nest inject metadata trap", () => {
  it("requires @Inject on every generated Nest constructor param", () => {
    const { decisions, standards } = loadFixtureStandards();
    const answers = {
      ...resolveExample(decisions, "minimal-api-express-drizzle"),
      http: "nest",
    };
    const resolved = resolveOrThrow(answers, decisions, standards);
    const tree = compose({
      blueprint: resolved.blueprint,
      layers: loadTemplateLayers(resolved.layers, resolved.answers),
    });
    const missing: string[] = [];
    for (const [file, source] of Object.entries(tree)) {
      if (!file.startsWith("apps/api/src/") || !file.endsWith(".ts")) continue;
      if (file.endsWith(".test.ts")) continue;
      missing.push(...constructorsMissingInject(source, file));
    }
    expect(missing).toEqual([]);
  });
});
