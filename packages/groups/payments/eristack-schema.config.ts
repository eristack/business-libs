import { defineSchemaConfig } from "@eristack/schema/db";

const idColumn = {
  module: "@eristack/primitives/entity-id/drizzle",
  name: "entityIdColumn",
} as const;

const paymentManagerModelNames = {
  paymentIntents: "EristackPaymentManagerPaymentIntent",
  gatewayEvents: "EristackPaymentManagerGatewayEvent",
} as const;

export default defineSchemaConfig({
  outputs: [
    {
      definition: "./schema/payment-manager.schema.ts",
      drizzle: {
        out: "./src/payment-manager/drizzle/tables.generated.ts",
        idColumn,
      },
      prisma: {
        out: "./prisma/payment-manager.{provider}.prisma",
        providers: ["postgresql", "sqlite"],
        modelNames: paymentManagerModelNames,
      },
    },
  ],
});