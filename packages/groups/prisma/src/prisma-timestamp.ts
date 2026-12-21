import type { AppDbDialect } from "./dialect.js";
import type { PrismaClientLike } from "./types.js";

export type PrismaTimestampColumnMode = "iso" | "date" | "epoch-ms";

export type PrismaTimestampKind = "string" | "datetime";

export type ResolvePrismaTimestampKindOptions = {
  /** Prefer this when the app already knows the active database (e.g. from `openPrisma`). */
  provider?: AppDbDialect;
  mode: PrismaTimestampColumnMode;
};

type PrismaWithActiveProvider = PrismaClientLike & {
  /** Prisma 7 client engine field — guarded by tests on generated sqlite + postgresql clients. */
  _activeProvider?: string;
};

/** Resolve whether iso-style timestamps are written as strings (sqlite) or DateTime. */
export function resolvePrismaProvider(
  prisma: PrismaClientLike,
  explicit?: AppDbDialect,
): AppDbDialect {
  if (explicit === "pgsql" || explicit === "sqlite") {
    return explicit;
  }
  const active = (prisma as PrismaWithActiveProvider)._activeProvider;
  if (active === "sqlite") {
    return "sqlite";
  }
  if (active === "postgresql" || active === "postgres" || active === "cockroachdb") {
    return "pgsql";
  }
  return "pgsql";
}

export function resolvePrismaTimestampKind(
  prisma: PrismaClientLike,
  options: ResolvePrismaTimestampKindOptions,
): PrismaTimestampKind {
  const provider = resolvePrismaProvider(prisma, options.provider);
  if (options.mode === "iso" && provider === "sqlite") {
    return "string";
  }
  return "datetime";
}

/** Map a domain ISO string to the Prisma write shape for `timestamp({ mode: "iso" })` on sqlite vs postgres. */
export function toPrismaIsoTimestamp(
  iso: string,
  provider: AppDbDialect,
): string | Date {
  return provider === "sqlite" ? iso : new Date(iso);
}

/** Normalise values read from Prisma (string, Date, unix ms) to an ISO-8601 UTC string with ms. */
export function fromPrismaTimestamp(
  value: string | Date | number | bigint | null | undefined,
): string | null {
  if (value === null || value === undefined) {
    return null;
  }
  if (typeof value === "string") {
    return normalizeIsoString(value);
  }
  if (value instanceof Date) {
    return value.toISOString();
  }
  const ms = typeof value === "bigint" ? Number(value) : value;
  return new Date(ms).toISOString();
}

function normalizeIsoString(value: string): string {
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) {
    return value;
  }
  return d.toISOString();
}