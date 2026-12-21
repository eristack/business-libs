import { defineConfig } from "tsup";
import { eristackTsupOptions } from "../../../tooling/config/tsup.mjs";

export default defineConfig(
  eristackTsupOptions({
    entry: {
      index: "src/index.ts",
      "db/index": "src/db/index.ts",
      "db/drizzle/index": "src/db/drizzle/index.ts",
      "db/prisma/index": "src/db/prisma/index.ts",
      "db/parity/index": "src/db/parity/index.ts",
      cli: "src/cli.ts",
    },
    external: ["drizzle-orm", /^drizzle-orm\//, "drizzle-kit", /^drizzle-kit\//, "pg", "prisma", /^prisma\//],
  }),
);
