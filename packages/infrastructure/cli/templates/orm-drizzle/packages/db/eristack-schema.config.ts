import { defineSchemaConfig } from "@eristack/schema/db";

export default defineSchemaConfig({
  outputs: [
    {
      definition: "./schema/app.schema.ts",
      drizzle: {
        out: "./src/generated/drizzle/app.generated.ts",
        dialects: ["pgsql", "sqlite"],
        idColumn: {
          module: "@eristack/primitives/entity-id/drizzle",
          name: "entityIdColumn",
        },
      },
    },
  ],
});
