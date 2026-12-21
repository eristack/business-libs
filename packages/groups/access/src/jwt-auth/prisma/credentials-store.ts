import type { PrismaClientLike } from "@eristack/prisma";
import type { CredentialRecord, CredentialStore } from "../core/types.js";

export type EristackJwtAuthCredentialRow = {
  id: string;
  subject: string;
  username: string;
  passwordHash: string;
  createdAt: bigint;
  updatedAt: bigint;
  disabledAt: bigint | null;
};

export type EristackJwtAuthCredentialDelegate = {
  create(args: { data: EristackJwtAuthCredentialRow }): Promise<unknown>;
  findFirst(args: {
    where: { username?: string; subject?: string; id?: string };
  }): Promise<EristackJwtAuthCredentialRow | null>;
  updateMany(args: {
    where: { id: string };
    data: Partial<
      Pick<EristackJwtAuthCredentialRow, "passwordHash" | "updatedAt" | "disabledAt">
    >;
  }): Promise<{ count: number }>;
};

export type JwtAuthCredentialPrismaClient = PrismaClientLike & {
  eristackJwtAuthCredential: EristackJwtAuthCredentialDelegate;
};

function toMs(value: Date): number {
  return value.getTime();
}

function toDate(ms: bigint | number | null | undefined): Date | null {
  if (ms == null) return null;
  return new Date(Number(ms));
}

function toRecord(row: EristackJwtAuthCredentialRow): CredentialRecord {
  return {
    id: row.id,
    subject: row.subject,
    username: row.username,
    passwordHash: row.passwordHash,
    createdAt: new Date(Number(row.createdAt)),
    updatedAt: new Date(Number(row.updatedAt)),
    disabledAt: toDate(row.disabledAt),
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
          createdAt: BigInt(toMs(record.createdAt)),
          updatedAt: BigInt(toMs(record.updatedAt)),
          disabledAt: record.disabledAt ? BigInt(toMs(record.disabledAt)) : null,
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
        data: { passwordHash, updatedAt: BigInt(toMs(updatedAt)) },
      });
    },

    async disable(id, disabledAt) {
      const ms = toMs(disabledAt);
      await prisma.eristackJwtAuthCredential.updateMany({
        where: { id },
        data: { disabledAt: BigInt(ms), updatedAt: BigInt(ms) },
      });
    },
  };
}