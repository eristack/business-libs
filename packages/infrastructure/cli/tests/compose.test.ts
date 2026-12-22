import { describe, expect, it } from "vitest";
import { compose, serializeTree } from "../src/core/compose.js";
import { contentHash, sha256Hex, stripHashHeader } from "../src/core/hash.js";
import { applyMarkerPatch } from "../src/core/markers.js";
import { resolveOrThrow } from "../src/core/resolve.js";
import { fixtureLayers } from "./fixture-layers.js";
import { loadFixtureStandards, resolveExample } from "./helpers.js";

describe("compose", () => {
  it("hashes the empty string to the SHA-256 known vector", () => {
    expect(sha256Hex("")).toBe(
      "e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855",
    );
  });

  it("applies fixture layers, marker patches, and stable hash headers", () => {
    const { decisions, standards } = loadFixtureStandards();
    const answers = resolveExample(decisions, "minimal-api-express-drizzle");
    const resolved = resolveOrThrow(answers, decisions, standards);
    const first = compose({
      blueprint: resolved.blueprint,
      layers: fixtureLayers(),
    });
    const second = compose({
      blueprint: resolved.blueprint,
      layers: fixtureLayers(),
    });
    expect(serializeTree(first)).toBe(serializeTree(second));
    expect(Object.keys(first).sort()).toEqual([
      ".env.example",
      "README.md",
      "eristack.json",
      "package.json",
    ]);

    const readme = first["README.md"] ?? "";
    const stripped = stripHashHeader(readme);
    expect(stripped.layerId).toBe("base");
    expect(stripped.hash).toBe(contentHash(stripped.body));
    expect(stripped.body).toContain("Composed by the fixture package layer.");
    expect(readme.endsWith("\n")).toBe(true);

    const pkg = JSON.parse(first["package.json"] ?? "{}") as {
      dependencies?: Record<string, string>;
      scripts?: Record<string, string>;
    };
    expect(pkg.dependencies?.["@eristack/cli-fixture"]).toBe("0.0.0");
    expect(pkg.scripts?.test).toBe("vitest run");
    const pkgText = first["package.json"] ?? "";
    expect(pkgText.endsWith("\n")).toBe(true);
    expect(pkgText.indexOf('"dependencies"')).toBeLessThan(pkgText.indexOf('"name"'));
    expect(first["eristack.json"]?.endsWith("\n")).toBe(true);
    expect(first[".env.example"]).toContain("ERISTACK_FIXTURE=");
  });

  it("keeps marker patches idempotent", () => {
    const once = applyMarkerPatch("alpha\n<!-- @eristack:readme -->\nomega\n", {
      file: "README.md",
      insert: "patched",
      marker: "<!-- @eristack:readme -->",
    });
    const twice = applyMarkerPatch(once, {
      file: "README.md",
      insert: "patched",
      marker: "<!-- @eristack:readme -->",
    });
    expect(twice).toBe(once);
  });

  it("applies the same insert on a second marker", () => {
    const once = applyMarkerPatch(
      "alpha\n<!-- @eristack:sqlite -->\n<!-- @eristack:pgsql -->\nomega\n",
      {
        file: "schema.ts",
        insert: "    ...magic,",
        marker: "<!-- @eristack:sqlite -->",
      },
    );
    const twice = applyMarkerPatch(once, {
      file: "schema.ts",
      insert: "    ...magic,",
      marker: "<!-- @eristack:pgsql -->",
    });
    expect(twice).toContain("<!-- @eristack:sqlite -->\n    ...magic,");
    expect(twice).toContain("<!-- @eristack:pgsql -->\n    ...magic,");
  });
});
