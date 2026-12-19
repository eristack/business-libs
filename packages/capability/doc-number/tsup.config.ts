import { defineConfig } from "tsup";
import { eristackTsupOptions } from "../../../tooling/config/tsup.mjs";

export default defineConfig(
  eristackTsupOptions({
    entry: [
    "src/backseat/index.ts",
    "src/backseat/store/index.ts",
    "src/index.ts",
    "src/testing/index.ts",
    "src/drizzle/index.ts",
    "src/rest/index.ts",
    "src/express/index.ts",
    "src/nest/index.ts",
    "src/client/index.ts",
    "src/react/index.ts",
    "src/zod/index.ts",
  ],
    external: [
    "@eristack/entity-id",
    "@eristack/entity-id/drizzle",
    "@eristack/backseat",
    "@eristack/runtime/rest",
    "@eristack/backseat/store",
    "@eristack/runtime/store/adapters",
    "@eristack/runtime/data-grid",
    "@eristack/timestamp",
    "drizzle-orm",
    "drizzle-orm/pg-core",
    "drizzle-orm/mysql-core",
    "drizzle-orm/sqlite-core",
    "express",
    "@nestjs/common",
    "@nestjs/core",
    "react",
    "@tanstack/react-query",
    "@tanstack/react-form",
    "reflect-metadata",
    "rxjs",
    "zod",
  ],
  }),
);

