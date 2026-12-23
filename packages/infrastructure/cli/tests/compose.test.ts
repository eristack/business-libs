import { describe, expect, it } from "vitest";
import { compose, composeWithOrigins, serializeTree } from "../src/core/compose.js";
import { contentHash, sha256Hex, stripHashHeader } from "../src/core/hash.js";
import { buildLayer } from "../src/core/layers.js";
import { applyMarkerPatch, applyMarkerPatches } from "../src/core/markers.js";
import { resolveOrThrow } from "../src/core/resolve.js";
import { loadCatalog, loadTemplateLayers, readLayerSource } from "../src/node/templates.js";
import { fixtureLayers } from "./fixture-layers.js";
import { loadFixtureStandards, resolveExample } from "./helpers.js";
import { acceptedPairs, fullestApps } from "./support/option-pairs.js";

/** `{ a, type B, c as d }` → `["a", "B", "d"]`. */
function importedNames(clause: string): string[] {
  const braces = /\{([^}]*)\}/.exec(clause)?.[1] ?? "";
  const rest = clause.replace(/\{[^}]*\}/, "").replace(/^type\s/, "");
  return [...braces.split(","), ...rest.split(",")]
    .map((part) => part.trim().replace(/^type\s+/, "").split(/\s+as\s+/).at(-1)!.trim())
    .filter((name) => /^\w+$/.test(name));
}

/** Top-level names (imports included) and SQL tables a file declares more than once. */
function declaredTwice(file: string, content: string): string[] {
  if (!/\.(sql|tsx?)$/.test(file)) return [];
  const names = file.endsWith(".sql")
    ? [...content.matchAll(/CREATE (?:UNIQUE )?(?:TABLE|INDEX) ["`](\w+)["`]/g)].map((match) => match[1]!)
    : [
        ...[...content.matchAll(/^(?:export )?(?:const|function|class) (\w+)/gm)].map((match) => match[1]!),
        ...[...content.matchAll(/^import ([^"']+?) from ["']/gm)].flatMap((match) => importedNames(match[1]!)),
      ];
  return [...new Set(names.filter((name, index) => names.indexOf(name) !== index))];
}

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

  it("builds every accepted pair of choices and every fullest app, declaring nothing twice", () => {
    const { decisions, standards } = loadFixtureStandards();
    const problems: string[] = [];
    const built = new Set<string>();
    // Layers clash through the lines they add, so the apps with everything on show every clash.
    const fullest = fullestApps(decisions, standards);
    expect(fullest.length).toBeGreaterThan(50);
    for (const pair of [...acceptedPairs(decisions, standards), ...fullest]) {
      const key = JSON.stringify(pair.answers);
      if (built.has(key)) continue;
      built.add(key);
      const resolved = resolveOrThrow(pair.answers, decisions, standards);
      const files: Record<string, string> = {};
      const layers = loadTemplateLayers(resolved.layers, pair.answers);
      for (const layer of layers) {
        for (const file of layer.files) files[file.path] = file.content;
      }
      try {
        const tree = applyMarkerPatches(files, layers.flatMap((layer) => layer.patches));
        for (const [file, content] of Object.entries(tree)) {
          for (const name of declaredTwice(file, content)) {
            problems.push(`${pair.id}: ${file} declares ${name} twice`);
          }
        }
      } catch (error) {
        problems.push(`${pair.id}: ${error instanceof Error ? error.message : String(error)}`);
      }
    }
    expect(built.size).toBeGreaterThan(150);
    expect(problems).toEqual([]);
  });

  it("lets the domain choose a document's status, never the client", () => {
    const { decisions, standards } = loadFixtureStandards();
    const problems = new Set<string>();
    const handlers = new Set<string>();
    for (const { answers } of fullestApps(decisions, standards)) {
      const resolved = resolveOrThrow(answers, decisions, standards);
      const layers = loadTemplateLayers(resolved.layers, answers);
      const files = compose({ blueprint: resolved.blueprint, layers });
      for (const [file, content] of Object.entries(files)) {
        if (!/^apps\/(api|web)\/src\/.*\.ts$/.test(file)) continue;
        if (/\bbody\??\.status\b/.test(content)) problems.add(`${file} takes a status from the request`);
        if (!/\.patch\(\s*"\/documents|@Patch\("documents|method: "PATCH"/.test(content)) continue;
        handlers.add(content);
        if (!content.includes("transitionDocument(")) problems.add(`${file} skips transitionDocument`);
      }
    }
    expect([...problems]).toEqual([]);
    // Express and Nest, each with Drizzle, Prisma and tenancy, plus the Backseat backend.
    expect(handlers.size).toBeGreaterThanOrEqual(7);
  });

  it("applies a patch that two layers share only once", () => {
    const patch = { file: "a.ts", insert: "const comms = 1;", marker: "// @eristack:setup" };
    const files = { "a.ts": "// @eristack:setup\n" };
    expect(applyMarkerPatches(files, [patch, { ...patch, insert: "const own = 2;" }, patch])).toEqual({
      "a.ts": "// @eristack:setup\nconst own = 2;\nconst comms = 1;\n",
    });
  });

  it("reports which layer wrote each file and each inserted line", () => {
    const { decisions, standards } = loadFixtureStandards();
    const answers = resolveExample(decisions, "all-modules-single-tenant");
    const resolved = resolveOrThrow(answers, decisions, standards);
    const layers = loadTemplateLayers(resolved.layers, answers);
    const { files, origins } = composeWithOrigins({ blueprint: resolved.blueprint, layers });
    expect(files).toEqual(compose({ blueprint: resolved.blueprint, layers }));
    expect(Object.keys(origins)).toEqual(Object.keys(files));

    const app = origins["apps/api/src/app.ts"]!;
    expect(app.layer).toBe("http-express");
    expect(app.changedBy).toEqual(
      expect.arrayContaining(["frontend-react", "module-accounting", "module-payments"]),
    );
    const lines = files["apps/api/src/app.ts"]!.split("\n");
    const written = (layer: string) =>
      app.inserted
        .filter((item) => item.layer === layer)
        .flatMap((item) => lines.slice(item.from - 1, item.to));
    expect(written("module-accounting").join("\n")).toContain("registerAccountingRoutes(app");
    expect(written("frontend-react").join("\n")).toContain("applyBrowserCors(app)");
    expect(written("module-inventory")).not.toContain("");

    const sql = origins["packages/db/drizzle/pg/0000_init.sql"]!;
    const sqlLines = files["packages/db/drizzle/pg/0000_init.sql"]!.split("\n");
    for (const item of sql.inserted.filter((entry) => entry.layer === "module-payments")) {
      expect(sqlLines.slice(item.from - 1, item.to).join("\n")).toContain("payment");
    }
    expect(origins["package.json"]).toMatchObject({ inserted: [], layer: "base" });
    expect(origins[".env.example"]!.changedBy).toContain("module-payments");
  });

  it("builds a layer from its source without touching the disk", () => {
    const { decisions } = loadFixtureStandards();
    const answers = resolveExample(decisions, "minimal-api-express-drizzle");
    const source = readLayerSource("api-keys");
    expect(source.files.some((file) => file.path.startsWith("when-prisma/"))).toBe(true);
    const layer = buildLayer(source, answers, loadCatalog());
    expect(layer.files.every((file) => !file.path.includes("when-"))).toBe(true);
    expect(layer.files.every((file) => !file.content.includes("{{project.name}}"))).toBe(true);
    expect(layer.patches.some((patch) => patch.insert.includes("(req) =>"))).toBe(false);
    const manifest = layer.files.find((file) => file.path.endsWith("package.json"));
    expect(manifest?.content ?? "").not.toContain("catalog:");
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
