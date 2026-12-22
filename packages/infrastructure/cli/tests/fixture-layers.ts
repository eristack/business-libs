import type { Layer } from "../src/core/types.js";

export const fixtureReadmeLayer: Layer = {
  deps: {},
  env: [],
  files: [
    {
      content: `# Fixture ERP

This tree is the phase-1 run-1 composer fixture. Real templates land in run 2.

<!-- @eristack:readme -->
`,
      path: "README.md",
    },
  ],
  id: "base",
  patches: [],
  scripts: {},
};

export const fixturePackageLayer: Layer = {
  deps: {
    "@eristack/cli-fixture": "0.0.0",
  },
  env: ["ERISTACK_FIXTURE"],
  files: [
    {
      content: `{
  "name": "fixture-erp",
  "private": true,
  "type": "module"
}
`,
      path: "package.json",
    },
  ],
  id: "fixture-package",
  patches: [
    {
      file: "README.md",
      insert: "Composed by the fixture package layer.",
      marker: "<!-- @eristack:readme -->",
    },
  ],
  scripts: {
    test: "vitest run",
  },
};

export function fixtureLayers(): Layer[] {
  return [fixtureReadmeLayer, fixturePackageLayer];
}
