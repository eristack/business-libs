import { defineConfig } from "tsup";
import { eristackTsupOptions } from "../../../tooling/config/tsup.mjs";

export default defineConfig(
  eristackTsupOptions({
    entry: ["src/index.ts", "src/zod/index.ts"],
    external: ["@eristack/timestamp", "zod"],
  }),
);
