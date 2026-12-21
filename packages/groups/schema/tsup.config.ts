import { defineConfig } from "tsup";
import { eristackTsupOptions } from "../../../tooling/config/tsup.mjs";

export default defineConfig(
  eristackTsupOptions({
    // CommonJS builds need `import.meta.url`; without the shim `require()` of these entries throws.
    shims: true,
    entry: {
      index: "src/index.ts",
      "db/index": "src/db/index.ts",
      "db/drizzle/index": "src/db/drizzle/index.ts",
      "db/prisma/index": "src/db/prisma/index.ts",
      "db/parity/index": "src/db/parity/index.ts",
      cli: "src/cli.ts",
      "parity-sqlite-cli": "src/parity-sqlite-cli.ts",
    },
    external: ["drizzle-orm", /^drizzle-orm\//, "drizzle-kit", /^drizzle-kit\//, "pg", "prisma", /^prisma\//, "better-sqlite3", /^@prisma\//],
  }),
);
