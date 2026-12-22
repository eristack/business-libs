import {
  defineTable,
  defineTableSet,
  id,
  int,
  text,
  timestamp,
} from "../../../src/db/index.js";

/** Shaped like an ERP: header/child documents, a self-reference, composite keys, three parents. */
export const platform = defineTableSet({
  area: "platform",
  fixedNames: true,
  tables: {
    users: defineTable({
      name: "users",
      columns: { id: id().primaryKey(), email: text({ maxLength: 120 }).unique() },
    }),
  },
});

export const erp = defineTableSet({
  area: "erp",
  fixedNames: true,
  tables: {
    ports: defineTable({
      name: "ports",
      columns: { id: id().primaryKey(), code: text({ maxLength: 16 }), name: text({ maxLength: 120 }) },
      indexes: [
        { name: "ports_code_lower_idx", columns: [{ expression: "lower({code})" }], unique: true },
        { name: "ports_name_lower_idx", columns: [{ expression: "lower({name})" }] },
      ],
    }),
    partners: defineTable({
      name: "partners",
      columns: { id: id().primaryKey(), name: text({ maxLength: 120 }) },
    }),
    jobs: defineTable({
      name: "jobs",
      columns: {
        id: id().primaryKey(),
        number: text({ maxLength: 32 }).unique(),
        partnerId: id().references("partners.id", { onDelete: "cascade" }),
        parentJobId: id().nullable().references("jobs.id", { onDelete: "set null" }),
        createdBy: id().references("platform.users.id"),
        createdAt: timestamp({ mode: "iso" }),
        archivedAt: timestamp({ mode: "iso" }).nullable(),
      },
      indexes: [
        { name: "jobs_created_desc_idx", columns: [{ column: "createdAt", order: "desc" }] },
        { name: "jobs_open_idx", columns: ["partnerId"], where: "{archivedAt} is null" },
      ],
    }),
    jobLines: defineTable({
      name: "job_lines",
      columns: {
        jobId: id().references("jobs.id", { onDelete: "cascade" }),
        lineNo: int(),
        description: text({ maxLength: 200 }),
      },
      primaryKey: ["jobId", "lineNo"],
    }),
    jobLineNotes: defineTable({
      name: "job_line_notes",
      columns: { id: id().primaryKey(), jobId: id(), lineNo: int(), body: text() },
      foreignKeys: [
        {
          name: "job_line_notes_line_fk",
          columns: ["jobId", "lineNo"],
          references: { table: "jobLines", columns: ["jobId", "lineNo"] },
          onDelete: "cascade",
          onUpdate: "restrict",
        },
      ],
    }),
    jobLegs: defineTable({
      name: "job_legs",
      columns: {
        jobId: id().references("jobs.id", { onDelete: "cascade" }),
        seq: int(),
        originPortId: id().references("ports.id"),
        destinationPortId: id().references("ports.id"),
      },
      primaryKey: ["jobId", "seq"],
    }),
  },
});
