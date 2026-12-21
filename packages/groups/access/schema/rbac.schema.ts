import { defineTable, defineTableSet, text } from "@eristack/schema/db";

export const tables = defineTableSet({
  area: "rbac",
  prefix: { param: "prefix", default: "rbac" },
  tables: {
    permissions: defineTable({
      name: "{prefix}_permissions",
      columns: {
        name: text({ maxLength: 255 }).primaryKey(),
        description: text({ maxLength: 512 }).nullable(),
      },
    }),
    roles: defineTable({
      name: "{prefix}_roles",
      columns: {
        name: text({ maxLength: 255 }).primaryKey(),
        description: text({ maxLength: 512 }).nullable(),
      },
    }),
    rolePermissions: defineTable({
      name: "{prefix}_role_permissions",
      columns: {
        role: text({ maxLength: 255 }),
        permission: text({ maxLength: 255 }),
      },
      primaryKey: ["role", "permission"],
    }),
    subjectRoles: defineTable({
      name: "{prefix}_subject_roles",
      columns: {
        subject: text({ maxLength: 255 }),
        role: text({ maxLength: 255 }),
      },
      primaryKey: ["subject", "role"],
    }),
    subjectPermissions: defineTable({
      name: "{prefix}_subject_permissions",
      columns: {
        subject: text({ maxLength: 255 }),
        permission: text({ maxLength: 255 }),
      },
      primaryKey: ["subject", "permission"],
    }),
  },
});