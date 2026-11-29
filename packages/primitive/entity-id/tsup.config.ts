import { defineConfig } from "tsup";
import { eristackTsupOptions } from "../../../internal/tsup-config.mjs";

export default defineConfig(
  eristackTsupOptions({
    entry: ["src/index.ts", "src/drizzle/index.ts", "src/zod/index.ts"],
    external: ["drizzle-orm", "zod"],
  }),
);
