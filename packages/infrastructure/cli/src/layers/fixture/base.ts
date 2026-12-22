import type { Layer } from "../../core/types.js";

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
