import { defineSchemaConfig } from "@eristack/schema/db";

const idColumn = {
  module: "@eristack/primitives/entity-id/drizzle",
  name: "entityIdColumn",
} as const;

const epochIdempotencyModelNames = {
  counters: "EristackEpochCounter",
  records: "EristackIdempotencyRecord",
  messages: "EristackOutboxMessage",
  documents: "EristackBackseatDocument",
} as const;

export default defineSchemaConfig({
  outputs: [
    {
      definition: "./schema/epoch.schema.ts",
      drizzle: { out: "./src/epoch/drizzle/tables.generated.ts" },
      prisma: {
        out: "./prisma/epoch.{provider}.prisma",
        providers: ["postgresql", "sqlite"],
        modelNames: { counters: epochIdempotencyModelNames.counters },
      },
    },
    {
      definition: "./schema/idempotency.schema.ts",
      drizzle: { out: "./src/idempotency/drizzle/tables.generated.ts" },
      prisma: {
        out: "./prisma/idempotency.{provider}.prisma",
        providers: ["postgresql", "sqlite"],
        modelNames: { records: epochIdempotencyModelNames.records },
      },
    },
    {
      definition: "./schema/outbox.schema.ts",
      drizzle: {
        out: "./src/outbox/drizzle/tables.generated.ts",
        idColumn,
      },
      prisma: {
        out: "./prisma/outbox.{provider}.prisma",
        providers: ["postgresql", "sqlite"],
        modelNames: { messages: epochIdempotencyModelNames.messages },
      },
    },
    {
      definition: "./schema/store.schema.ts",
      drizzle: {
        out: "./src/store/drizzle/tables.generated.ts",
        dialects: ["pgsql", "sqlite"],
      },
      prisma: {
        out: "./prisma/store.{provider}.prisma",
        providers: ["postgresql", "sqlite"],
        modelNames: { documents: epochIdempotencyModelNames.documents },
      },
    },
    {
      definition: "./schema/tenancy.schema.ts",
      drizzle: {
        out: "./src/tenancy/drizzle/tables.generated.ts",
        dialects: ["pgsql", "sqlite"],
      },
    },
  ],
});