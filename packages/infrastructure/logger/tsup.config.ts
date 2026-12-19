import { defineConfig } from "tsup";
import { eristackTsupOptions } from "../../../tooling/config/tsup.mjs";

export default defineConfig(
  eristackTsupOptions({
    entry: ["src/index.ts", "src/express/index.ts", "src/nest/index.ts"],
    external: ["express", "@nestjs/common", "rxjs"],
  }),
);
