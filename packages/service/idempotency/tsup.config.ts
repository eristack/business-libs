import { defineConfig } from "tsup";
import { eristackTsupOptions } from "../../../internal/tsup-config.mjs";

export default defineConfig(
  eristackTsupOptions({
    entry: [
    "src/index.ts",
    "src/drizzle/index.ts",
    "src/express/index.ts",
    "src/nest/index.ts",
    "src/client/index.ts",
    "src/zod/index.ts",
    "src/testing/index.ts",
  ],
    external: [
    "@nestjs/common",
    "@nestjs/core",
    "drizzle-orm",
    "drizzle-orm/pg-core",
    "drizzle-orm/mysql-core",
    "drizzle-orm/sqlite-core",
    "express",
    "rxjs",
    "zod",
  ],
  }),
);
