import { defineConfig } from "tsup";
import { eristackTsupOptions } from "../../../internal/tsup-config.mjs";

export default defineConfig(
  eristackTsupOptions({
    entry: ["src/index.ts", "src/zod/index.ts", "src/react/index.ts"],
    external: ["decimal.js", "zod", "react"],
  }),
);
