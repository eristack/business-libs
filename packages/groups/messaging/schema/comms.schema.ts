import { defineTable, defineTableSet, id, text, timestamp } from "@eristack/schema/db";

export const tables = defineTableSet({
  area: "comms",
  prefix: { param: "prefix", default: "comms" },
  tables: {
    messages: defineTable({
      name: "{prefix}_messages",
      columns: {
        id: id().primaryKey(),
        channel: text({ maxLength: 16 }),
        vendor: text({ maxLength: 64 }),
        idempotencyKey: text({ maxLength: 255 }),
        status: text({ maxLength: 32 }),
        to: text({ maxLength: 255 }),
        subject: text({ maxLength: 512 }).nullable(),
        providerMessageId: text({ maxLength: 255 }).nullable(),
        metadataJson: text().nullable(),
        createdAt: timestamp({ mode: "iso" }),
        updatedAt: timestamp({ mode: "iso" }),
      },
      indexes: [
        {
          name: "{prefix}_msg_idem_uq",
          columns: ["vendor", "idempotencyKey"],
          unique: true,
        },
      ],
    }),
    deliveryEvents: defineTable({
      name: "{prefix}_delivery_events",
      columns: {
        id: id().primaryKey(),
        vendor: text({ maxLength: 64 }),
        eventType: text({ maxLength: 128 }),
        providerEventId: text({ maxLength: 255 }).nullable(),
        messageId: text({ maxLength: 36 }).nullable(),
        payloadJson: text(),
        receivedAt: timestamp({ mode: "iso" }),
      },
      indexes: [
        {
          name: "{prefix}_delivery_evt_uq",
          columns: ["vendor", "providerEventId"],
          unique: true,
        },
      ],
    }),
  },
});