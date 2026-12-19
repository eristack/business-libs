import { defineConfig } from "tsup";
import { eristackTsupOptions } from "../../../tooling/config/tsup.mjs";

export default defineConfig(
  eristackTsupOptions({
    entry: ["src/index.ts"],
    external: ["@eristack/design-system", "@eristack/multitab", "react"],
  }),
);
