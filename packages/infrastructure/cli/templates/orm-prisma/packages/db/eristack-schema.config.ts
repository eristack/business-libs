import { defineSchemaConfig } from "@eristack/schema/db";

export default defineSchemaConfig({
  outputs: [
    {
      definition: "./schema/app.schema.ts",
      prisma: {
        out: "./prisma/fragments/app.{provider}.prisma",
        providers: ["postgresql", "sqlite"],
      },
    },
  ],
});
