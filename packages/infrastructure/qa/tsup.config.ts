import { defineConfig } from "tsup";
import { eristackTsupOptions } from "../../../tooling/config/tsup.mjs";

export default defineConfig(
  eristackTsupOptions({
    entry: { "playwright/index": "src/playwright/index.ts" },
    external: ["@playwright/test"],
  }),
);
