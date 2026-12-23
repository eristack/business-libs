import { bool, defineTable, defineTableSet, id, int, text, timestamp } from "@eristack/schema/db";

export const tables = defineTableSet({
  area: "qups",
  prefix: { param: "prefix", default: "qups" },
  tables: {
    profiles: defineTable({
      name: "{prefix}_pricing_profiles",
      columns: {
        id: text({ maxLength: 64 }).primaryKey(),
        entityKey: text({ maxLength: 255 }),
        defaultTruth: text({ maxLength: 64 }),
        defaultCurrencyCode: text({ maxLength: 16 }),
        defaultTaxRatePercent: text({ maxLength: 32 }).nullable(),
        defaultTaxMode: text({ maxLength: 32 }).nullable(),
        active: bool(),
        createdAt: timestamp({ mode: "date" }),
        updatedAt: timestamp({ mode: "date" }),
      },
    }),
    fields: defineTable({
      name: "{prefix}_pricing_fields",
      columns: {
        id: id().primaryKey(),
        profileId: text({ maxLength: 64 }),
        key: text({ maxLength: 128 }),
        label: text({ maxLength: 255 }).nullable(),
        kind: text({ maxLength: 32 }),
        role: text({ maxLength: 32 }),
        enabled: bool(),
        required: bool().nullable(),
        position: int(),
      },
    }),
    profileModifierKinds: defineTable({
      name: "{prefix}_pricing_profile_modifier_kinds",
      columns: {
        profileId: text({ maxLength: 64 }),
        kind: text({ maxLength: 32 }),
      },
      primaryKey: ["profileId", "kind"],
    }),
    modifiers: defineTable({
      name: "{prefix}_pricing_line_modifiers",
      columns: {
        id: id().primaryKey(),
        lineId: text({ maxLength: 64 }),
        position: int(),
        kind: text({ maxLength: 32 }),
        type: text({ maxLength: 32 }),
        percent: text({ maxLength: 32 }).nullable(),
        amount: text({ maxLength: 64 }).nullable(),
        currency: text({ maxLength: 16 }).nullable(),
      },
    }),
    fieldValues: defineTable({
      name: "{prefix}_pricing_line_field_values",
      columns: {
        lineId: text({ maxLength: 64 }),
        fieldKey: text({ maxLength: 128 }),
        value: text({ maxLength: 512 }),
        currency: text({ maxLength: 16 }).nullable(),
      },
      primaryKey: ["lineId", "fieldKey"],
    }),
  },
});