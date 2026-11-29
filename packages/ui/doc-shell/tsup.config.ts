import { defineConfig } from "tsup";
import { eristackTsupOptions } from "../../../internal/tsup-config.mjs";

export default defineConfig(
  eristackTsupOptions({
    entry: ["src/index.ts"],
    external: ["@eristack/design-system", "@eristack/multitab", "react"],
  }),
);
