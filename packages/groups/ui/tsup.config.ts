import { defineConfig } from "tsup";
import { eristackTsupOptions } from "../../../tooling/config/tsup.mjs";

export default defineConfig(
  eristackTsupOptions({
    entry: {
      "command-palette/index": "src/command-palette/index.ts",
      "design-system/index": "src/design-system/index.ts",
      "design-system/react/index": "src/design-system/react/index.ts",
      "doc-shell/index": "src/doc-shell/index.ts",
      "feedback/index": "src/feedback/index.ts",
      "feedback/react/index": "src/feedback/react/index.ts",
      "filter-builder/index": "src/filter-builder/index.ts",
      "form-ui/index": "src/form-ui/index.ts",
      "line-grid/index": "src/line-grid/index.ts",
      "list-shell/index": "src/list-shell/index.ts",
      "master-detail/index": "src/master-detail/index.ts",
      "multitab/index": "src/multitab/index.ts",
      "multitab/react/index": "src/multitab/react/index.ts",
      "multitab/react/tanstack": "src/multitab/react/tanstack.tsx",
      "policy-ui/index": "src/policy-ui/index.ts",
      "spreadsheet-operator/index": "src/spreadsheet-operator/index.ts",
      "spreadsheet-operator/react/index": "src/spreadsheet-operator/react/index.ts",
    },
    external: [
      "@eristack/runtime/data-grid",
      "@eristack/primitives/money",
      "@eristack/primitives/money/react",
      "@eristack/primitives/percent",
      "@eristack/access/pbac",
      "@eristack/business/qups",
      "@eristack/access/rbac",
      "@eristack/primitives/timestamp",
      "@tanstack/react-query",
      "@tanstack/react-router",
      "react",
      "react-dom",
      "tailwindcss",
    ],
  }),
);