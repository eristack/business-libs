import { defineConfig } from "tsup";
import { eristackTsupOptions } from "../../../internal/tsup-config.mjs";

export default defineConfig(
  eristackTsupOptions({
    entry: ["src/index.ts", "src/zod/index.ts", "src/bundled/index.ts"],
    external: ["zod"],
    platform: "node",
    shims: true,
  }),
);
