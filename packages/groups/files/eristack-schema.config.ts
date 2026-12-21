import { defineSchemaConfig } from "@eristack/schema/db";

const idColumn = {
  module: "@eristack/primitives/entity-id/drizzle",
  name: "entityIdColumn",
} as const;

export default defineSchemaConfig({
  outputs: [
    {
      definition: "./schema/file-manager.schema.ts",
      drizzle: {
        out: "./src/file-manager/drizzle/tables.generated.ts",
        idColumn,
      },
      prisma: {
        out: "./prisma/file-manager.{provider}.prisma",
        providers: ["postgresql", "sqlite"],
        modelNames: { files: "EristackFileManagerFile" },
      },
    },
  ],
});