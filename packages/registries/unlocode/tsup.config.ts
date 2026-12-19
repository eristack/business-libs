import { defineConfig } from "tsup";
import { eristackTsupOptions } from "../../../tooling/config/tsup.mjs";

export default defineConfig(
  eristackTsupOptions({
    entry: ["src/index.ts", "src/zod/index.ts"],
    external: ["zod", "@eristack/iso-3166"],
  }),
);
