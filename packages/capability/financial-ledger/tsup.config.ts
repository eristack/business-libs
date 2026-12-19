import { defineConfig } from "tsup";
import { eristackTsupOptions } from "../../../tooling/config/tsup.mjs";

export default defineConfig(
  eristackTsupOptions({
    entry: [
    "src/index.ts",
    "src/testing/index.ts",
    "src/drizzle/index.ts",
    "src/backseat/index.ts",
    "src/backseat/store/index.ts",
  ],
    external: [
    "@eristack/backseat",
    "@eristack/backseat/store",
    "@eristack/runtime/store/adapters",
    "@eristack/hash-chained-ledger",
    "@eristack/hash-chained-ledger/backseat",
    "@eristack/money",
    "drizzle-orm",
    "drizzle-orm/pg-core",
    "drizzle-orm/mysql-core",
    "drizzle-orm/sqlite-core",
  ],
  }),
);

