import type { PrismaClientLike } from "@eristack/prisma";
import type { RefreshTokenRecord, RefreshTokenStore } from "../core/types.js";

export type EristackJwtAuthRefreshTokenRow = {
  id: string;
  subject: string;
  tokenHash: string;
  familyId: string;
  expiresAt: Date;
  revokedAt: Date | null;
  createdAt: Date;
  replacedByTokenId: string | null;
  claims: Record<string, unknown> | null;
};

export type EristackJwtAuthRefreshTokenDelegate = {
  create(args: {
    data: {
      id: string;
      subject: string;
      tokenHash: string;
      familyId: string;
      expiresAt: Date;
      revokedAt?: Date | null;
      createdAt: Date;
      replacedByTokenId?: string | null;
      claims?: Record<string, unknown>;
    };
  }): Promise<unknown>;
  findFirst(args: {
    where: { tokenHash?: string; id?: string };
  }): Promise<EristackJwtAuthRefreshTokenRow | null>;
  findMany(args: {
    where: {
      subject?: string;
      revokedAt?: null;
      expiresAt?: { gt: Date };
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
      revokedAt?: Date | null;
      replacedByTokenId?: string | null;
    };
  }): Promise<{ count: number }>;
};

export type JwtAuthRefreshPrismaClient = PrismaClientLike & {
  eristackJwtAuthRefreshToken: EristackJwtAuthRefreshTokenDelegate;
};

function parseClaims(
  value: Record<string, unknown> | null,
): Record<string, unknown> | undefined {
  if (value == null) return undefined;
  return value;
}

function toRecord(row: EristackJwtAuthRefreshTokenRow): RefreshTokenRecord {
  return {
    id: row.id,
    subject: row.subject,
    tokenHash: row.tokenHash,
    familyId: row.familyId,
    expiresAt: row.expiresAt,
    revokedAt: row.revokedAt,
    createdAt: row.createdAt,
    replacedByTokenId: row.replacedByTokenId,
    claims: parseClaims(row.claims),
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
          expiresAt: record.expiresAt,
          revokedAt: record.revokedAt,
          createdAt: record.createdAt,
          replacedByTokenId: record.replacedByTokenId,
          // Omitted means database NULL; Prisma rejects a literal null for Json columns.
          ...(record.claims != null ? { claims: record.claims } : {}),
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
          expiresAt: { gt: now },
        },
      });
      return rows
        .map(toRecord)
        .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
    },

    async revoke(id, revokedAt) {
      await prisma.eristackJwtAuthRefreshToken.updateMany({
        where: { id, revokedAt: null },
        data: { revokedAt },
      });
    },

    async revokeFamily(familyId, revokedAt) {
      await prisma.eristackJwtAuthRefreshToken.updateMany({
        where: { familyId, revokedAt: null },
        data: { revokedAt },
      });
    },

    async revokeAllForSubject(subject, revokedAt) {
      await prisma.eristackJwtAuthRefreshToken.updateMany({
        where: { subject, revokedAt: null },
        data: { revokedAt },
      });
    },

    async markReplaced(id, replacedByTokenId, revokedAt) {
      await prisma.eristackJwtAuthRefreshToken.updateMany({
        where: { id },
        data: {
          replacedByTokenId,
          revokedAt,
        },
      });
    },
  };
}