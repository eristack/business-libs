import type { PrismaClientLike } from "@eristack/prisma";
import type { CredentialRecord, CredentialStore } from "../core/types.js";

export type EristackJwtAuthCredentialRow = {
  id: string;
  subject: string;
  username: string;
  passwordHash: string;
  createdAt: Date;
  updatedAt: Date;
  disabledAt: Date | null;
};

export type EristackJwtAuthCredentialDelegate = {
  create(args: {
    data: {
      id: string;
      subject: string;
      username: string;
      passwordHash: string;
      createdAt: Date;
      updatedAt: Date;
      disabledAt?: Date | null;
    };
  }): Promise<unknown>;
  findFirst(args: {
    where: { username?: string; subject?: string; id?: string };
  }): Promise<EristackJwtAuthCredentialRow | null>;
  updateMany(args: {
    where: { id: string };
    data: Partial<Pick<EristackJwtAuthCredentialRow, "passwordHash" | "updatedAt" | "disabledAt">>;
  }): Promise<{ count: number }>;
};

export type JwtAuthCredentialPrismaClient = PrismaClientLike & {
  eristackJwtAuthCredential: EristackJwtAuthCredentialDelegate;
};

function toRecord(row: EristackJwtAuthCredentialRow): CredentialRecord {
  return {
    id: row.id,
    subject: row.subject,
    username: row.username,
    passwordHash: row.passwordHash,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
    disabledAt: row.disabledAt,
  };
}

export function createPrismaCredentialStore(
  prisma: JwtAuthCredentialPrismaClient,
): CredentialStore {
  return {
    async save(record) {
      await prisma.eristackJwtAuthCredential.create({
        data: {
          id: record.id,
          subject: record.subject,
          username: record.username,
          passwordHash: record.passwordHash,
          createdAt: record.createdAt,
          updatedAt: record.updatedAt,
          disabledAt: record.disabledAt,
        },
      });
    },

    async findByUsername(username) {
      const row = await prisma.eristackJwtAuthCredential.findFirst({
        where: { username: username.toLowerCase() },
      });
      return row ? toRecord(row) : null;
    },

    async findBySubject(subject) {
      const row = await prisma.eristackJwtAuthCredential.findFirst({
        where: { subject },
      });
      return row ? toRecord(row) : null;
    },

    async updatePasswordHash(id, passwordHash, updatedAt) {
      await prisma.eristackJwtAuthCredential.updateMany({
        where: { id },
        data: { passwordHash, updatedAt },
      });
    },

    async disable(id, disabledAt) {
      await prisma.eristackJwtAuthCredential.updateMany({
        where: { id },
        data: { disabledAt, updatedAt: disabledAt },
      });
    },
  };
}