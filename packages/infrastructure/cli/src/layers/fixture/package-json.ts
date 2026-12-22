import type { Layer } from "../../core/types.js";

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
