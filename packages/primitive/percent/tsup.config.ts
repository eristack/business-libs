import { defineConfig } from "tsup";
import { eristackTsupOptions } from "../../../tooling/config/tsup.mjs";

export default defineConfig(
  eristackTsupOptions({
    entry: ["src/index.ts", "src/zod/index.ts", "src/react/index.ts"],
    external: ["decimal.js", "zod", "react"],
  }),
);
