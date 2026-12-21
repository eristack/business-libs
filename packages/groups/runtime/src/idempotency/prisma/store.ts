import {
  fromPrismaTimestamp,
  isUniqueViolation,
  resolvePrismaProvider,
  toPrismaIsoTimestamp,
  type AppDbDialect,
  type PrismaClientLike,
} from "@eristack/prisma";
import type { IdempotencyRecord, IdempotencyStore } from "../core/types.js";

export type PrismaIdempotencyStoreOptions = {
  provider?: AppDbDialect;
};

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
      leaseExpiresAt: Date | string | null;
      createdAt: Date | string;
      updatedAt: Date | string;
    };
  }): Promise<EristackIdempotencyRecordRow>;
  update(args: {
    where: { storageKey: string };
    data: {
      state?: string;
      requestHash?: string;
      responseJson?: string | null;
      errorMessage?: string | null;
      leaseExpiresAt?: Date | string | null;
      updatedAt: Date | string;
    };
  }): Promise<EristackIdempotencyRecordRow>;
};

export type IdempotencyPrismaClient = PrismaClientLike & {
  eristackIdempotencyRecord: EristackIdempotencyRecordDelegate;
};

function rowFromPrisma(row: {
  storageKey: string;
  state: string;
  requestHash: string;
  responseJson: string | null;
  errorMessage: string | null;
  leaseExpiresAt: Date | string | null;
  createdAt: Date | string;
  updatedAt: Date | string;
}): EristackIdempotencyRecordRow {
  return {
    storageKey: row.storageKey,
    state: row.state,
    requestHash: row.requestHash,
    responseJson: row.responseJson,
    errorMessage: row.errorMessage,
    leaseExpiresAt: fromPrismaTimestamp(row.leaseExpiresAt),
    createdAt: fromPrismaTimestamp(row.createdAt) ?? "",
    updatedAt: fromPrismaTimestamp(row.updatedAt) ?? "",
  };
}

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
  options?: PrismaIdempotencyStoreOptions,
): IdempotencyStore {
  const provider = resolvePrismaProvider(prisma, options?.provider);
  const writeIso = (iso: string) => toPrismaIsoTimestamp(iso, provider);
  const writeIsoNullable = (iso: string | null) =>
    iso === null ? null : toPrismaIsoTimestamp(iso, provider);

  const t = prisma.eristackIdempotencyRecord;
  const nowIso = () => new Date().toISOString();

  async function read(key: string) {
    const row = await t.findUnique({ where: { storageKey: key } });
    return row ? rowToRecord(rowFromPrisma(row)) : null;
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
              leaseExpiresAt: writeIsoNullable(leaseIso),
              createdAt: writeIso(stamp),
              updatedAt: writeIso(stamp),
            },
          });
          return true;
        }
        await t.update({
          where: { storageKey: input.key },
          data: {
            state: "pending",
            requestHash: input.requestHash,
            leaseExpiresAt: writeIsoNullable(leaseIso),
            responseJson: null,
            errorMessage: null,
            updatedAt: writeIso(stamp),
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
          updatedAt: writeIso(nowIso()),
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
          updatedAt: writeIso(nowIso()),
        },
      });
    },
  };
}