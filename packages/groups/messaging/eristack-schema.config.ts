import { defineSchemaConfig } from "@eristack/schema/db";

const idColumn = {
  module: "@eristack/primitives/entity-id/drizzle",
  name: "entityIdColumn",
} as const;

const commsModelNames = {
  messages: "EristackCommsMessage",
  deliveryEvents: "EristackCommsDeliveryEvent",
} as const;

export default defineSchemaConfig({
  outputs: [
    {
      definition: "./schema/comms.schema.ts",
      drizzle: {
        out: "./src/comms/drizzle/tables.generated.ts",
        idColumn,
      },
      prisma: {
        out: "./prisma/comms.{provider}.prisma",
        providers: ["postgresql", "sqlite"],
        modelNames: commsModelNames,
      },
    },
  ],
});