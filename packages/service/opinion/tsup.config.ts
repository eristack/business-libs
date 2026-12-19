import { defineConfig } from "tsup";
import { eristackTsupOptions } from "../../../tooling/config/tsup.mjs";

export default defineConfig(
  eristackTsupOptions({
    entry: ["src/index.ts", "src/express/index.ts", "src/openapi/index.ts", "src/nest/index.ts"],
    external: ["@eristack/runtime/rest", "@eristack/access/pbac", "@nestjs/common", "express"],
  }),
);


