import { defineConfig } from "tsup";
import { eristackTsupOptions } from "../../../internal/tsup-config.mjs";

export default defineConfig(
  eristackTsupOptions({
    entry: [
    "src/index.ts",
    "src/sendgrid/index.ts",
    "src/postmark/index.ts",
    "src/mailgun/index.ts",
    "src/resend/index.ts",
    "src/twilio/index.ts",
    "src/vonage/index.ts",
    "src/meta-whatsapp/index.ts",
    "src/drizzle/index.ts",
    "src/rest/index.ts",
    "src/express/index.ts",
    "src/nest/index.ts",
    "src/testing/index.ts",
    "src/zod/index.ts",
  ],
    external: [
    "@eristack/entity-id",
    "@eristack/entity-id/drizzle",
    "drizzle-orm",
    "drizzle-orm/pg-core",
    "drizzle-orm/mysql-core",
    "drizzle-orm/sqlite-core",
    "express",
    "zod",
  ],
  }),
);
