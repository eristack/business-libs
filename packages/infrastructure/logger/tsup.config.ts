import { defineConfig } from "tsup";
import { eristackTsupOptions } from "../../../internal/tsup-config.mjs";

export default defineConfig(
  eristackTsupOptions({
    entry: ["src/index.ts", "src/express/index.ts", "src/nest/index.ts"],
    external: ["express", "@nestjs/common", "rxjs"],
  }),
);
