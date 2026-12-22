import { defineConfig } from "tsup";
import { eristackTsupOptions } from "../../../tooling/config/tsup.mjs";

export default defineConfig(
  eristackTsupOptions({
    entry: ["src/index.ts", "src/node/index.ts", "src/cli.ts"],
    banner: { js: "" },
    external: ["yaml"],
    shims: true,
  }),
);
