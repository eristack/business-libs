import { bool, defineTable, id, int, text, timestamp } from "@eristack/schema/db";

export const tables = {
  formats: defineTable({
    name: "doc_number_formats",
    columns: {
      id: text({ maxLength: 64 }).primaryKey(),
      entityKey: text({ maxLength: 255 }),
      pattern: text({ maxLength: 512 }),
      reset: text({ maxLength: 32 }),
      prefix: text({ maxLength: 128 }).nullable(),
      timezone: text({ maxLength: 64 }).nullable(),
      active: bool(),
      createdAt: timestamp({ mode: "date" }),
      updatedAt: timestamp({ mode: "date" }),
    },
  }),
  sequences: defineTable({
    name: "doc_number_sequences",
    columns: {
      id: id().primaryKey(),
      formatId: text({ maxLength: 64 }),
      periodKey: text({ maxLength: 32 }),
      scope: text({ maxLength: 64 }).default(""),
      currentValue: int(),
      updatedAt: timestamp({ mode: "date" }),
    },
    indexes: [
      {
        name: "{table}_format_period_scope_uidx",
        columns: ["formatId", "periodKey", "scope"],
        unique: true,
      },
    ],
  }),
};