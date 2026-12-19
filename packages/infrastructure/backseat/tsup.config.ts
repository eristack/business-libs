import { defineConfig } from "tsup";
import { eristackTsupOptions } from "../../../tooling/config/tsup.mjs";

const modules = [
  "rbac",
  "abac",
  "pbac",
  "jwt-auth",
  "qups",
  "hash-chained-ledger",
  "data-grid",
  "epoch",
  "file-manager",
] as const;

const moduleEntries = Object.fromEntries(
  modules.flatMap((m) => [
    [`modules/${m}/index`, `src/modules/${m}/index.ts`],
    [`modules/${m}/store/index`, `src/modules/${m}/store/index.ts`],
  ]),
);

export default defineConfig(
  eristackTsupOptions({
    entry: {
      index: "src/index.ts",
      "testing/index": "src/testing/index.ts",
      "store/index": "src/store/index.ts",
      "react/index": "src/react/index.ts",
      "seeds/index": "src/seeds/index.ts",
      "adapters/index": "src/adapters/index.ts",
      "drizzle/index": "src/drizzle/index.ts",
      "workshop/index": "src/workshop/index.ts",
      "express/index": "src/express/index.ts",
      "nest/index": "src/nest/index.ts",
      "ports/index": "src/ports/index.ts",
      "client/index": "src/client/index.ts",
      ...moduleEntries,
    },
    external: [
      "@eristack/primitives/entity-id",
      "@eristack/primitives/entity-id/drizzle",
      "@eristack/access",
      "@eristack/access/rbac",
      "@eristack/access/abac",
      "@eristack/access/pbac",
      "@eristack/access/jwt-auth",
      "@eristack/access/jwt-auth/rest",
      "@eristack/business",
      "@eristack/business/qups",
      "@eristack/business/hash-chained-ledger",
      "@eristack/runtime",
      "@eristack/runtime/store",
      "@eristack/runtime/store/adapters",
      "@eristack/runtime/store/atomic",
      "@eristack/runtime/store/client",
      "@eristack/runtime/store/drizzle",
      "@eristack/runtime/store/express",
      "@eristack/runtime/store/nest",
      "@eristack/runtime/data-grid",
      "@eristack/runtime/data-grid/rest",
      "@eristack/runtime/epoch",
      "@eristack/runtime/epoch/rest",
      "@eristack/files",
      "@eristack/files/file-manager",
      "@eristack/files/file-manager/rest",
      "@eristack/files/file-manager/testing",
      "drizzle-orm",
      "drizzle-orm/better-sqlite3",
      "drizzle-orm/pg-core",
      "drizzle-orm/sqlite-core",
      "better-sqlite3",
      "react",
      "@tanstack/react-query",
      "express",
      "@nestjs/common",
    ],
  }),
);