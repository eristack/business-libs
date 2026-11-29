import { defineConfig } from "tsup";
import { eristackTsupOptions } from "../../../internal/tsup-config.mjs";

export default defineConfig(
  eristackTsupOptions({
    entry: [
    "src/index.ts",
    "src/testing/index.ts",
    "src/drizzle/index.ts",
    "src/rest/index.ts",
    "src/express/index.ts",
    "src/nest/index.ts",
    "src/client/index.ts",
    "src/react/index.ts",
    "src/backseat/index.ts",
    "src/backseat/store/index.ts",
    "src/zod/index.ts",
    "src/logger/index.ts",
  ],
    external: [
    "@eristack/backseat",
    "@eristack/backseat/adapters",
    "@eristack/backseat/store",
    "@nestjs/common",
    "@nestjs/core",
    "@tanstack/react-query",
    "drizzle-orm",
    "drizzle-orm/pg-core",
    "drizzle-orm/mysql-core",
    "drizzle-orm/sqlite-core",
    "express",
    "react",
    "reflect-metadata",
    "rxjs",
    "zod",
  ],
  }),
);
