import { defineSchemaConfig } from "@eristack/schema/db";

const idColumn = {
  module: "@eristack/primitives/entity-id/drizzle",
  name: "entityIdColumn",
} as const;

export default defineSchemaConfig({
  outputs: [
    {
      definition: "./schema/doc-number.schema.ts",
      drizzle: {
        out: "./src/doc-number/drizzle/tables.generated.ts",
        idColumn,
      },
      prisma: {
        out: "./prisma/doc-number.{provider}.prisma",
        providers: ["postgresql", "sqlite"],
        modelNames: {
          formats: "EristackDocNumberFormat",
          sequences: "EristackDocNumberSequence",
        },
      },
    },
    {
      definition: "./schema/hash-chained-ledger.schema.ts",
      drizzle: {
        out: "./src/hash-chained-ledger/drizzle/tables.generated.ts",
        idColumn,
      },
      prisma: {
        out: "./prisma/hash-chained-ledger.{provider}.prisma",
        providers: ["postgresql", "sqlite"],
        modelNames: {
          entries: "EristackHclEntry",
          snapshots: "EristackHclSnapshot",
        },
      },
    },
    {
      definition: "./schema/qups.schema.ts",
      drizzle: {
        out: "./src/qups/drizzle/tables.generated.ts",
        idColumn,
      },
      prisma: {
        out: "./prisma/qups.{provider}.prisma",
        providers: ["postgresql", "sqlite"],
        modelNames: {
          profiles: "EristackQupsPricingProfile",
          fields: "EristackQupsPricingField",
          profileModifierKinds: "EristackQupsPricingProfileModifierKind",
          modifiers: "EristackQupsPricingLineModifier",
          fieldValues: "EristackQupsPricingLineFieldValue",
        },
      },
    },
    {
      definition: "./schema/valuations.schema.ts",
      drizzle: {
        out: "./src/valuations/drizzle/tables.generated.ts",
        idColumn,
      },
      prisma: {
        out: "./prisma/valuations.{provider}.prisma",
        providers: ["postgresql", "sqlite"],
        modelNames: {
          costLayers: "EristackValCostLayer",
        },
      },
    },
  ],
});