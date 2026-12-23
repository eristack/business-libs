import { defineConfig } from "tsup";
import { eristackTsupOptions } from "../../../tooling/config/tsup.mjs";

export default defineConfig(
  eristackTsupOptions({
    entry: [
      "src/index.ts",
      "src/schema/index.ts",
      "src/kit-helpers/index.ts",
      "src/child-delta/index.ts",
    ],
  }),
);
