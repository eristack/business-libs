import { defineTable, defineTableSet, id, text, timestamp } from "@eristack/schema/db";

export const tables = defineTableSet({
  area: "file-manager",
  prefix: { param: "prefix", default: "file_manager" },
  tables: {
    files: defineTable({
      name: "{prefix}_files",
      columns: {
        id: id().primaryKey(),
        status: text({ maxLength: 32 }),
        namespace: text({ maxLength: 128 }),
        ownerId: text({ maxLength: 128 }).nullable().column("owner_id"),
        clientUploadId: text({ maxLength: 255 }).nullable().column("client_upload_id"),
        refJson: text().column("ref_json"),
        createdAt: timestamp({ mode: "iso", mysqlFsp: 3 }).column("created_at"),
        updatedAt: timestamp({ mode: "iso", mysqlFsp: 3 }).column("updated_at"),
        readyAt: timestamp({ mode: "iso", mysqlFsp: 3 }).nullable().column("ready_at"),
      },
      indexes: [
        {
          name: "{prefix}_files_client_upload_uq",
          columns: ["namespace", "clientUploadId"],
          unique: true,
        },
      ],
    }),
  },
});