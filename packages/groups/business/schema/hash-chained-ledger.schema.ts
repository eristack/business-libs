import { defineTable, defineTableSet, int, text } from "@eristack/schema/db";

export const tables = defineTableSet({
  area: "hash-chained-ledger",
  prefix: { param: "prefix", default: "hcl" },
  tables: {
    entries: defineTable({
      name: "{prefix}_entries",
      columns: {
        id: text({ maxLength: 64 }).primaryKey(),
        chainId: text({ maxLength: 191 }),
        sequence: int(),
        openingBalance: text({ maxLength: 64 }),
        inAmount: text({ maxLength: 64 }),
        outAmount: text({ maxLength: 64 }),
        adjustment: text({ maxLength: 64 }),
        closingBalance: text({ maxLength: 64 }),
        entryType: text({ maxLength: 128 }),
        entryTypeId: text({ maxLength: 191 }),
        occurredAt: text({ maxLength: 40 }),
        prevHash: text({ maxLength: 64 }).nullable(),
        entryHash: text({ maxLength: 64 }),
        metaJson: text().nullable(),
        idempotencyKey: text({ maxLength: 255 }).nullable(),
      },
      indexes: [
        {
          name: "{prefix}_entries_chain_seq_uq",
          columns: ["chainId", "sequence"],
          unique: true,
        },
        {
          name: "{prefix}_entries_idem_uq",
          columns: ["chainId", "idempotencyKey"],
          unique: true,
        },
      ],
    }),
    snapshots: defineTable({
      name: "{prefix}_snapshots",
      columns: {
        chainId: text({ maxLength: 191 }).primaryKey(),
        sequence: int(),
        balance: text({ maxLength: 64 }),
        entryHash: text({ maxLength: 64 }),
        updatedAt: text({ maxLength: 40 }),
      },
    }),
  },
});