import { defineConfig } from "tsup";
import { eristackTsupOptions } from "../../../tooling/config/tsup.mjs";

export default defineConfig(
  eristackTsupOptions({
    entry: {
      "file-manager/index": "src/file-manager/index.ts",
      "file-manager/s3/index": "src/file-manager/s3/index.ts",
      "file-manager/testing/index": "src/file-manager/testing/index.ts",
      "file-manager/drizzle/index": "src/file-manager/drizzle/index.ts",
      "file-manager/rest/index": "src/file-manager/rest/index.ts",
      "file-manager/express/index": "src/file-manager/express/index.ts",
      "file-manager/nest/index": "src/file-manager/nest/index.ts",
      "file-manager/client/index": "src/file-manager/client/index.ts",
      "file-manager/react/index": "src/file-manager/react/index.ts",
      "file-manager/zod/index": "src/file-manager/zod/index.ts",
      "file-manager/backseat/index": "src/file-manager/backseat/index.ts",
      "file-manager/backseat/store/index": "src/file-manager/backseat/store/index.ts",
      "pdf-render/index": "src/pdf-render/index.ts",
      "spreadsheet-render/index": "src/spreadsheet-render/index.ts",
    },
    external: [
      "@eristack/primitives/entity-id",
      "@eristack/primitives/entity-id/drizzle",
      "@eristack/backseat",
      "@eristack/runtime/store/adapters",
      "@eristack/backseat/store",
      "@aws-sdk/client-s3",
      "@aws-sdk/s3-request-presigner",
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