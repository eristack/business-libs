import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { afterEach, describe, expect, it } from "vitest";
import {
  canUsePrisma,
  createPrismaSqliteTestClient,
  createTestSqliteDb,
  execSql,
  canUseBetterSqlite,
} from "@internal/test-harness";
import { createRbac } from "../../src/rbac/index.js";
import { createDrizzleRbacStore, createRbacTables } from "../../src/rbac/drizzle/index.js";
import { createPrismaRbacStore } from "../../src/rbac/prisma/index.js";

const RBAC_FRAGMENT = path.join(
  path.dirname(fileURLToPath(import.meta.url)),
  "../../prisma/rbac.prisma",
);

const RBAC_DDL = [
  `CREATE TABLE rbac_permissions (
    name TEXT PRIMARY KEY,
    description TEXT
  )`,
  `CREATE TABLE rbac_roles (
    name TEXT PRIMARY KEY,
    description TEXT
  )`,
  `CREATE TABLE rbac_role_permissions (
    role TEXT NOT NULL,
    permission TEXT NOT NULL,
    PRIMARY KEY (role, permission)
  )`,
  `CREATE TABLE rbac_subject_roles (
    subject TEXT NOT NULL,
    role TEXT NOT NULL,
    PRIMARY KEY (subject, role)
  )`,
  `CREATE TABLE rbac_subject_permissions (
    subject TEXT NOT NULL,
    permission TEXT NOT NULL,
    PRIMARY KEY (subject, permission)
  )`,
];

describe.skipIf(!canUsePrisma())("rbac prisma integration", () => {
  let client: Awaited<ReturnType<typeof createPrismaSqliteTestClient>>;

  afterEach(() => {
    client?.cleanup();
  });

  it("assignRole + can() via Prisma store", async () => {
    client = await createPrismaSqliteTestClient({ fragments: [RBAC_FRAGMENT] });
    const rbac = createRbac({
      store: createPrismaRbacStore(client.prisma),
    });

    await rbac.definePermission({ name: "orders.read" });
    await rbac.definePermission({ name: "orders.create" });
    await rbac.defineRole({
      name: "clerk",
      permissions: ["orders.read", "orders.create"],
    });

    await rbac.assignRole({ subject: "user_1", role: "clerk" });

    expect(await rbac.can("user_1", "orders.create")).toBe(true);
    expect(await rbac.can("user_1", "orders.read")).toBe(true);
    expect(await rbac.can("user_1", "orders.approve")).toBe(false);
  });

  describe.skipIf(!canUseBetterSqlite())("drizzle → prisma table parity", () => {
    it("reads role assignments written by the Drizzle adapter", async () => {
      const dir = mkdtempSync(path.join(tmpdir(), "rbac-parity-"));
      const dbFile = path.join(dir, "parity.sqlite");
      const drizzleHandle = createTestSqliteDb(dbFile);
      execSql(drizzleHandle.sqlite, RBAC_DDL);

      const tables = createRbacTables("sqlite");
      const drizzleRbac = createRbac({
        store: createDrizzleRbacStore({ db: drizzleHandle.db, tables }),
      });
      await drizzleRbac.definePermission({ name: "items.read" });
      await drizzleRbac.defineRole({ name: "viewer", permissions: ["items.read"] });
      await drizzleRbac.assignRole({ subject: "user_parity", role: "viewer" });
      drizzleHandle.close();

      client = await createPrismaSqliteTestClient({
        fragments: [RBAC_FRAGMENT],
        sqlitePath: dbFile,
        applySchema: false,
      });
      const prismaRbac = createRbac({
        store: createPrismaRbacStore(client.prisma),
      });
      expect(await prismaRbac.can("user_parity", "items.read")).toBe(true);
    });
  });
});