import { defineConfig } from "tsup";
import { eristackTsupOptions } from "../../../tooling/config/tsup.mjs";

export default defineConfig(
  eristackTsupOptions({
    entry: {
      "payment-manager/index": "src/payment-manager/index.ts",
      "payment-manager/stripe/index": "src/payment-manager/stripe/index.ts",
      "payment-manager/xendit/index": "src/payment-manager/xendit/index.ts",
      "payment-manager/testing/index": "src/payment-manager/testing/index.ts",
      "payment-manager/drizzle/index": "src/payment-manager/drizzle/index.ts",
      "payment-manager/prisma/index": "src/payment-manager/prisma/index.ts",
      "payment-manager/rest/index": "src/payment-manager/rest/index.ts",
      "payment-manager/express/index": "src/payment-manager/express/index.ts",
      "payment-manager/nest/index": "src/payment-manager/nest/index.ts",
      "payment-manager/client/index": "src/payment-manager/client/index.ts",
      "payment-manager/react/index": "src/payment-manager/react/index.ts",
      "payment-manager/zod/index": "src/payment-manager/zod/index.ts",
    },
    external: [
      "@eristack/prisma",
      "@eristack/primitives/entity-id",
      "@eristack/primitives/entity-id/drizzle",
      "@eristack/primitives/money",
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
      "stripe",
      "zod",
    ],
  }),
);