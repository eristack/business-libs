import {
  runInTransaction,
  type PrismaClientLike,
  type PrismaTransactionClient,
} from "@eristack/prisma";
import type { RbacStore, RoleDef } from "../core/types.js";

export type EristackRbacPermissionRow = {
  name: string;
  description: string | null;
};

export type EristackRbacRoleRow = {
  name: string;
  description: string | null;
};

export type EristackRbacRolePermissionRow = {
  role: string;
  permission: string;
};

export type EristackRbacSubjectRoleRow = {
  subject: string;
  role: string;
};

export type EristackRbacSubjectPermissionRow = {
  subject: string;
  permission: string;
};

export type EristackRbacPermissionDelegate = {
  findMany(): Promise<EristackRbacPermissionRow[]>;
  deleteMany(args: { where: { name?: string } }): Promise<{ count: number }>;
  create(args: { data: EristackRbacPermissionRow }): Promise<unknown>;
};

export type EristackRbacRoleDelegate = {
  findMany(): Promise<EristackRbacRoleRow[]>;
  findFirst(args: { where: { name: string } }): Promise<EristackRbacRoleRow | null>;
  deleteMany(args: { where: { name?: string } }): Promise<{ count: number }>;
  create(args: { data: EristackRbacRoleRow }): Promise<unknown>;
};

export type EristackRbacRolePermissionDelegate = {
  findMany(args?: { where?: { role?: string } }): Promise<EristackRbacRolePermissionRow[]>;
  deleteMany(args: { where: { role?: string } }): Promise<{ count: number }>;
  createMany(args: { data: EristackRbacRolePermissionRow[] }): Promise<{ count: number }>;
};

export type EristackRbacSubjectRoleDelegate = {
  findMany(args: { where: { subject?: string; role?: string } }): Promise<EristackRbacSubjectRoleRow[]>;
  create(args: { data: EristackRbacSubjectRoleRow }): Promise<unknown>;
  deleteMany(args: {
    where: { subject?: string; role?: string };
  }): Promise<{ count: number }>;
};

export type EristackRbacSubjectPermissionDelegate = {
  findMany(args: {
    where: { subject?: string; permission?: string };
  }): Promise<EristackRbacSubjectPermissionRow[]>;
  create(args: { data: EristackRbacSubjectPermissionRow }): Promise<unknown>;
  deleteMany(args: {
    where: { subject?: string; permission?: string };
  }): Promise<{ count: number }>;
};

export type RbacPrismaClient = PrismaClientLike & {
  eristackRbacPermission: EristackRbacPermissionDelegate;
  eristackRbacRole: EristackRbacRoleDelegate;
  eristackRbacRolePermission: EristackRbacRolePermissionDelegate;
  eristackRbacSubjectRole: EristackRbacSubjectRoleDelegate;
  eristackRbacSubjectPermission: EristackRbacSubjectPermissionDelegate;
};

export function createPrismaRbacStore(prisma: RbacPrismaClient): RbacStore {
  return {
    async listPermissions() {
      const rows = await prisma.eristackRbacPermission.findMany();
      return rows.map((row) => ({
        name: row.name,
        description: row.description ?? undefined,
      }));
    },

    async upsertPermission(def) {
      await runInTransaction(prisma, async (tx: PrismaTransactionClient) => {
        const client = tx as RbacPrismaClient;
        await client.eristackRbacPermission.deleteMany({ where: { name: def.name } });
        await client.eristackRbacPermission.create({
          data: { name: def.name, description: def.description ?? null },
        });
      });
    },

    async listRoles() {
      const roleRows = await prisma.eristackRbacRole.findMany();
      const linkRows = await prisma.eristackRbacRolePermission.findMany();
      const byRole = new Map<string, string[]>();
      for (const link of linkRows) {
        const list = byRole.get(link.role) ?? [];
        list.push(link.permission);
        byRole.set(link.role, list);
      }
      return roleRows.map((row) => ({
        name: row.name,
        description: row.description ?? undefined,
        permissions: byRole.get(row.name) ?? [],
      }));
    },

    async upsertRole(def: RoleDef) {
      await runInTransaction(prisma, async (tx: PrismaTransactionClient) => {
        const client = tx as RbacPrismaClient;
        await client.eristackRbacRolePermission.deleteMany({ where: { role: def.name } });
        await client.eristackRbacRole.deleteMany({ where: { name: def.name } });
        await client.eristackRbacRole.create({
          data: { name: def.name, description: def.description ?? null },
        });
        if (def.permissions.length) {
          await client.eristackRbacRolePermission.createMany({
            data: def.permissions.map((permission) => ({
              role: def.name,
              permission,
            })),
          });
        }
      });
    },

    async deleteRole(name) {
      await runInTransaction(prisma, async (tx: PrismaTransactionClient) => {
        const client = tx as RbacPrismaClient;
        await client.eristackRbacRolePermission.deleteMany({ where: { role: name } });
        await client.eristackRbacSubjectRole.deleteMany({ where: { role: name } });
        await client.eristackRbacRole.deleteMany({ where: { name } });
      });
    },

    async getRole(name) {
      const role = await prisma.eristackRbacRole.findFirst({ where: { name } });
      if (!role) return null;
      const links = await prisma.eristackRbacRolePermission.findMany({
        where: { role: name },
      });
      return {
        name: role.name,
        description: role.description ?? undefined,
        permissions: links.map((l) => l.permission),
      };
    },

    async listSubjectRoles(subject) {
      const rows = await prisma.eristackRbacSubjectRole.findMany({ where: { subject } });
      return rows.map((r) => r.role);
    },

    async assignRole(subject, role) {
      const existing = await prisma.eristackRbacSubjectRole.findMany({
        where: { subject, role },
      });
      if (existing.length) return;
      await prisma.eristackRbacSubjectRole.create({ data: { subject, role } });
    },

    async revokeRole(subject, role) {
      await prisma.eristackRbacSubjectRole.deleteMany({ where: { subject, role } });
    },

    async listSubjectPermissions(subject) {
      const rows = await prisma.eristackRbacSubjectPermission.findMany({ where: { subject } });
      return rows.map((r) => r.permission);
    },

    async grantPermission(subject, permission) {
      const existing = await prisma.eristackRbacSubjectPermission.findMany({
        where: { subject, permission },
      });
      if (existing.length) return;
      await prisma.eristackRbacSubjectPermission.create({
        data: { subject, permission },
      });
    },

    async revokePermission(subject, permission) {
      await prisma.eristackRbacSubjectPermission.deleteMany({
        where: { subject, permission },
      });
    },
  };
}