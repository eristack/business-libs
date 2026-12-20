import { defineConfig } from "tsup";
import { eristackTsupOptions } from "../../../tooling/config/tsup.mjs";

export default defineConfig(
  eristackTsupOptions({
    entry: [
      "src/comms/index.ts",
      "src/comms/sendgrid/index.ts",
      "src/comms/postmark/index.ts",
      "src/comms/mailgun/index.ts",
      "src/comms/resend/index.ts",
      "src/comms/twilio/index.ts",
      "src/comms/vonage/index.ts",
      "src/comms/meta-whatsapp/index.ts",
      "src/comms/drizzle/index.ts",
      "src/comms/prisma/index.ts",
      "src/comms/rest/index.ts",
      "src/comms/express/index.ts",
      "src/comms/nest/index.ts",
      "src/comms/testing/index.ts",
      "src/comms/zod/index.ts",
      "src/email-template/index.ts",
    ],
    external: [
      "@eristack/prisma",
      "@eristack/primitives/entity-id",
      "@eristack/primitives/entity-id/drizzle",
      "drizzle-orm",
      "drizzle-orm/pg-core",
      "drizzle-orm/mysql-core",
      "drizzle-orm/sqlite-core",
      "express",
      "zod",
    ],
  }),
);