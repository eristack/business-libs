import type { PrismaClientLike } from "@eristack/prisma";
import type { RefreshTokenRecord, RefreshTokenStore } from "../core/types.js";

export type EristackJwtAuthRefreshTokenRow = {
  id: string;
  subject: string;
  tokenHash: string;
  familyId: string;
  expiresAt: number;
  revokedAt: number | null;
  createdAt: number;
  replacedByTokenId: string | null;
  claims: string | null;
};

export type EristackJwtAuthRefreshTokenDelegate = {
  create(args: { data: EristackJwtAuthRefreshTokenRow }): Promise<unknown>;
  findFirst(args: {
    where: { tokenHash?: string; id?: string };
  }): Promise<EristackJwtAuthRefreshTokenRow | null>;
  findMany(args: {
    where: {
      subject?: string;
      revokedAt?: null;
      expiresAt?: { gt: number };
    };
  }): Promise<EristackJwtAuthRefreshTokenRow[]>;
  updateMany(args: {
    where: {
      id?: string;
      familyId?: string;
      subject?: string;
      revokedAt?: null;
    };
    data: {
      revokedAt?: number | null;
      replacedByTokenId?: string | null;
    };
  }): Promise<{ count: number }>;
};

export type JwtAuthRefreshPrismaClient = PrismaClientLike & {
  eristackJwtAuthRefreshToken: EristackJwtAuthRefreshTokenDelegate;
};

function toMs(value: Date): number {
  return value.getTime();
}

function toDate(ms: number | null | undefined): Date | null {
  if (ms == null) return null;
  return new Date(ms);
}

function toRecord(row: EristackJwtAuthRefreshTokenRow): RefreshTokenRecord {
  return {
    id: row.id,
    subject: row.subject,
    tokenHash: row.tokenHash,
    familyId: row.familyId,
    expiresAt: new Date(row.expiresAt),
    revokedAt: toDate(row.revokedAt),
    createdAt: new Date(row.createdAt),
    replacedByTokenId: row.replacedByTokenId,
    claims: row.claims ? (JSON.parse(row.claims) as Record<string, unknown>) : undefined,
  };
}

export function createPrismaRefreshTokenStore(
  prisma: JwtAuthRefreshPrismaClient,
): RefreshTokenStore {
  return {
    async save(record) {
      await prisma.eristackJwtAuthRefreshToken.create({
        data: {
          id: record.id,
          subject: record.subject,
          tokenHash: record.tokenHash,
          familyId: record.familyId,
          expiresAt: toMs(record.expiresAt),
          revokedAt: record.revokedAt ? toMs(record.revokedAt) : null,
          createdAt: toMs(record.createdAt),
          replacedByTokenId: record.replacedByTokenId,
          claims: record.claims ? JSON.stringify(record.claims) : null,
        },
      });
    },

    async findByHash(tokenHash) {
      const row = await prisma.eristackJwtAuthRefreshToken.findFirst({
        where: { tokenHash },
      });
      return row ? toRecord(row) : null;
    },

    async findById(id) {
      const row = await prisma.eristackJwtAuthRefreshToken.findFirst({
        where: { id },
      });
      return row ? toRecord(row) : null;
    },

    async listActiveBySubject(subject, now) {
      const rows = await prisma.eristackJwtAuthRefreshToken.findMany({
        where: {
          subject,
          revokedAt: null,
          expiresAt: { gt: toMs(now) },
        },
      });
      return rows
        .map(toRecord)
        .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
    },

    async revoke(id, revokedAt) {
      await prisma.eristackJwtAuthRefreshToken.updateMany({
        where: { id, revokedAt: null },
        data: { revokedAt: toMs(revokedAt) },
      });
    },

    async revokeFamily(familyId, revokedAt) {
      await prisma.eristackJwtAuthRefreshToken.updateMany({
        where: { familyId, revokedAt: null },
        data: { revokedAt: toMs(revokedAt) },
      });
    },

    async revokeAllForSubject(subject, revokedAt) {
      await prisma.eristackJwtAuthRefreshToken.updateMany({
        where: { subject, revokedAt: null },
        data: { revokedAt: toMs(revokedAt) },
      });
    },

    async markReplaced(id, replacedByTokenId, revokedAt) {
      await prisma.eristackJwtAuthRefreshToken.updateMany({
        where: { id },
        data: {
          replacedByTokenId,
          revokedAt: toMs(revokedAt),
        },
      });
    },
  };
}