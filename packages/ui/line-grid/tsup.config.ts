import { defineConfig } from "tsup";
import { eristackTsupOptions } from "../../../tooling/config/tsup.mjs";

export default defineConfig(
  eristackTsupOptions({
    entry: ["src/index.ts"],
    external: ["@eristack/form-ui", "@eristack/money", "@eristack/qups", "react"],
  }),
);
