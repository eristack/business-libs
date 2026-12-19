import { defineConfig } from "tsup";
import { eristackTsupOptions } from "../../../tooling/config/tsup.mjs";

export default defineConfig(
  eristackTsupOptions({
    entry: [
    "src/index.ts",
    "src/testing/index.ts",
    "src/store/index.ts",
    "src/react/index.ts",
    "src/seeds/index.ts",
    "src/adapters/index.ts",
    "src/drizzle/index.ts",
    "src/workshop/index.ts",
    "src/express/index.ts",
    "src/nest/index.ts",
    "src/ports/index.ts",
    "src/client/index.ts",
  ],
    external: [
    "@eristack/primitives/entity-id",
    "@eristack/primitives/entity-id/drizzle",
    "drizzle-orm",
    "drizzle-orm/better-sqlite3",
    "drizzle-orm/pg-core",
    "drizzle-orm/sqlite-core",
    "better-sqlite3",
    "react",
    "@tanstack/react-query",
    "@eristack/access/jwt-auth",
    "@eristack/access/jwt-auth/backseat",
    "@eristack/runtime/epoch/backseat",
    "@eristack/access/pbac",
    "@eristack/access/pbac/backseat",
    "@eristack/business/qups/backseat",
    "express",
    "@nestjs/common",
  ],
  }),
);




