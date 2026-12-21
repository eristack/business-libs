import { defineTable, defineTableSet, id, text, timestamp } from "@eristack/schema/db";

export const tables = defineTableSet({
  area: "payment-manager",
  prefix: { param: "prefix", default: "payment_manager" },
  tables: {
    paymentIntents: defineTable({
      name: "{prefix}_payment_intents",
      columns: {
        id: id().primaryKey(),
        status: text({ maxLength: 32 }),
        gateway: text({ maxLength: 64 }),
        idempotencyKey: text({ maxLength: 255 }).column("idempotency_key"),
        amountJson: text().column("amount_json"),
        gatewayIntentId: text({ maxLength: 255 }).nullable().column("gateway_intent_id"),
        clientSecret: text().nullable().column("client_secret"),
        metadataJson: text().nullable().column("metadata_json"),
        ownerId: text({ maxLength: 255 }).nullable().column("owner_id"),
        createdAt: timestamp({ mode: "iso" }).column("created_at"),
        updatedAt: timestamp({ mode: "iso" }).column("updated_at"),
      },
      indexes: [
        { name: "{prefix}_intent_idem_uq", columns: ["gateway", "idempotencyKey"], unique: true },
      ],
    }),
    gatewayEvents: defineTable({
      name: "{prefix}_gateway_events",
      columns: {
        id: id().primaryKey(),
        gateway: text({ maxLength: 64 }),
        eventType: text({ maxLength: 128 }).column("event_type"),
        gatewayEventId: text({ maxLength: 255 }).nullable().column("gateway_event_id"),
        payloadJson: text().column("payload_json"),
        intentId: text({ maxLength: 36 }).nullable().column("intent_id"),
        receivedAt: timestamp({ mode: "iso" }).column("received_at"),
      },
      indexes: [
        { name: "{prefix}_gateway_evt_uq", columns: ["gateway", "gatewayEventId"], unique: true },
      ],
    }),
  },
});