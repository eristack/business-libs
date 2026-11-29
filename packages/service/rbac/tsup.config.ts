import { defineConfig } from "tsup";
import { eristackTsupOptions } from "../../../internal/tsup-config.mjs";

export default defineConfig(
  eristackTsupOptions({
    entry: [
    "src/backseat/index.ts",
    "src/backseat/store/index.ts",
    "src/index.ts",
    "src/testing/index.ts",
    "src/drizzle/index.ts",
    "src/express/index.ts",
    "src/nest/index.ts",
    "src/react/index.ts",
  ],
    external: [
    "@eristack/backseat",
    "@eristack/backseat/store",
    "@eristack/backseat/adapters",
    "drizzle-orm",
    "drizzle-orm/pg-core",
    "drizzle-orm/mysql-core",
    "drizzle-orm/sqlite-core",
    "express",
    "@nestjs/common",
    "@nestjs/core",
    "react",
    "reflect-metadata",
    "rxjs",
  ],
  }),
);
