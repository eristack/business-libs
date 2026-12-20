import { isUniqueViolation, type PrismaClientLike } from "@eristack/prisma";
import type { IdempotencyRecord, IdempotencyStore } from "../core/types.js";

export type EristackIdempotencyRecordRow = {
  storageKey: string;
  state: string;
  requestHash: string;
  responseJson: string | null;
  errorMessage: string | null;
  leaseExpiresAt: string | null;
  createdAt: string;
  updatedAt: string;
};

export type EristackIdempotencyRecordDelegate = {
  findUnique(args: {
    where: { storageKey: string };
  }): Promise<EristackIdempotencyRecordRow | null>;
  create(args: {
    data: {
      storageKey: string;
      state: string;
      requestHash: string;
      leaseExpiresAt: string | null;
      createdAt: string;
      updatedAt: string;
    };
  }): Promise<EristackIdempotencyRecordRow>;
  update(args: {
    where: { storageKey: string };
    data: {
      state?: string;
      requestHash?: string;
      responseJson?: string | null;
      errorMessage?: string | null;
      leaseExpiresAt?: string | null;
      updatedAt: string;
    };
  }): Promise<EristackIdempotencyRecordRow>;
};

export type IdempotencyPrismaClient = PrismaClientLike & {
  eristackIdempotencyRecord: EristackIdempotencyRecordDelegate;
};

function rowToRecord(row: EristackIdempotencyRecordRow): IdempotencyRecord {
  const lease = row.leaseExpiresAt ? Date.parse(row.leaseExpiresAt) : undefined;
  return {
    state: row.state as IdempotencyRecord["state"],
    requestHash: row.requestHash,
    result:
      row.responseJson != null && row.responseJson !== ""
        ? JSON.parse(row.responseJson)
        : undefined,
    errorMessage: row.errorMessage ?? undefined,
    leaseExpiresAt: Number.isFinite(lease) ? lease : undefined,
    createdAt: Date.parse(row.createdAt),
  };
}

export function createPrismaIdempotencyStore(
  prisma: IdempotencyPrismaClient,
): IdempotencyStore {
  const t = prisma.eristackIdempotencyRecord;
  const nowIso = () => new Date().toISOString();

  async function read(key: string) {
    const row = await t.findUnique({ where: { storageKey: key } });
    return row ? rowToRecord(row) : null;
  }

  return {
    get: read,
    async claim(input) {
      const now = Date.now();
      const existing = await read(input.key);
      if (existing?.state === "completed") return false;
      if (
        existing?.state === "pending" &&
        (existing.leaseExpiresAt == null || existing.leaseExpiresAt > now)
      ) {
        return false;
      }

      const leaseIso = new Date(now + (input.leaseMs ?? 60_000)).toISOString();
      const stamp = nowIso();
      try {
        if (!existing) {
          await t.create({
            data: {
              storageKey: input.key,
              state: "pending",
              requestHash: input.requestHash,
              leaseExpiresAt: leaseIso,
              createdAt: stamp,
              updatedAt: stamp,
            },
          });
          return true;
        }
        await t.update({
          where: { storageKey: input.key },
          data: {
            state: "pending",
            requestHash: input.requestHash,
            leaseExpiresAt: leaseIso,
            responseJson: null,
            errorMessage: null,
            updatedAt: stamp,
          },
        });
        return true;
      } catch (err) {
        if (isUniqueViolation(err)) return false;
        throw err;
      }
    },
    async complete(key, result) {
      await t.update({
        where: { storageKey: key },
        data: {
          state: "completed",
          responseJson: JSON.stringify(result),
          leaseExpiresAt: null,
          updatedAt: nowIso(),
        },
      });
    },
    async fail(key, errorMessage) {
      await t.update({
        where: { storageKey: key },
        data: {
          state: "failed",
          errorMessage,
          leaseExpiresAt: null,
          updatedAt: nowIso(),
        },
      });
    },
  };
}