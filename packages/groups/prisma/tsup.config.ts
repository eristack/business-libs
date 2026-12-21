import { defineConfig } from "tsup";
import { eristackTsupOptions } from "../../../tooling/config/tsup.mjs";

export default defineConfig(
  eristackTsupOptions({
    // CommonJS builds need `import.meta.url`; without the shim `require()` of these entries throws.
    shims: true,
    entry: {
      index: "src/index.ts",
      "schema/index": "src/schema/index.ts",
      cli: "src/cli.ts",
    },
    external: [
      "@prisma/adapter-better-sqlite3",
      "@prisma/adapter-pg",
      "@prisma/client",
      "prisma/config",
    ],
  }),
);