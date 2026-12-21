import {
  fromPrismaTimestamp,
  isUniqueViolation,
  resolvePrismaProvider,
  toPrismaIsoTimestamp,
  type AppDbDialect,
  type PrismaClientLike,
} from "@eristack/prisma";
import { isPaymentUniqueViolation } from "../core/duplicate-key.js";
import type {
  GatewayEvent,
  MoneyAmountJson,
  PaymentIntent,
  PaymentIntentStatus,
  PaymentManagerStore,
} from "../core/types.js";

export type PrismaPaymentManagerStoreOptions = {
  provider?: AppDbDialect;
};

export type EristackPaymentManagerPaymentIntentRow = {
  id: string;
  status: string;
  gateway: string;
  idempotencyKey: string;
  amountJson: string;
  gatewayIntentId: string | null;
  clientSecret: string | null;
  metadataJson: string | null;
  ownerId: string | null;
  createdAt: string;
  updatedAt: string;
};

export type EristackPaymentManagerGatewayEventRow = {
  id: string;
  gateway: string;
  eventType: string;
  gatewayEventId: string | null;
  payloadJson: string;
  intentId: string | null;
  receivedAt: string;
};

type PrismaIntentTimestamps = {
  createdAt: Date | string;
  updatedAt: Date | string;
};

export type EristackPaymentManagerPaymentIntentDelegate = {
  findFirst(args: {
    where:
      | { id: string }
      | { gateway: string; idempotencyKey: string }
      | { gateway: string; gatewayIntentId: string }
      | { ownerId?: string; status?: string };
    orderBy?: { createdAt: "desc" };
    take?: number;
    skip?: number;
  }): Promise<(EristackPaymentManagerPaymentIntentRow & PrismaIntentTimestamps) | null>;
  findMany(args: {
    where?: { ownerId?: string; status?: string };
    orderBy?: { createdAt: "desc" };
    take?: number;
    skip?: number;
  }): Promise<(EristackPaymentManagerPaymentIntentRow & PrismaIntentTimestamps)[]>;
  create(args: {
    data: Omit<EristackPaymentManagerPaymentIntentRow, "createdAt" | "updatedAt"> &
      PrismaIntentTimestamps;
  }): Promise<EristackPaymentManagerPaymentIntentRow & PrismaIntentTimestamps>;
  update(args: {
    where: { id: string };
    data: Partial<
      Omit<EristackPaymentManagerPaymentIntentRow, "createdAt" | "updatedAt">
    > & {
      updatedAt?: Date | string;
    };
  }): Promise<EristackPaymentManagerPaymentIntentRow & PrismaIntentTimestamps>;
};

export type EristackPaymentManagerGatewayEventDelegate = {
  findFirst(args: {
    where: { gateway: string; gatewayEventId: string };
  }): Promise<(EristackPaymentManagerGatewayEventRow & { receivedAt: Date | string }) | null>;
  create(args: {
    data: Omit<EristackPaymentManagerGatewayEventRow, "receivedAt"> & {
      receivedAt: Date | string;
    };
  }): Promise<EristackPaymentManagerGatewayEventRow & { receivedAt: Date | string }>;
  findMany(args: {
    where: { intentId: string };
    orderBy: { receivedAt: "desc" };
  }): Promise<(EristackPaymentManagerGatewayEventRow & { receivedAt: Date | string })[]>;
};

export type PaymentManagerPrismaClient = PrismaClientLike & {
  eristackPaymentManagerPaymentIntent: EristackPaymentManagerPaymentIntentDelegate;
  eristackPaymentManagerGatewayEvent: EristackPaymentManagerGatewayEventDelegate;
};

function isStoreUniqueViolation(err: unknown): boolean {
  return isUniqueViolation(err) || isPaymentUniqueViolation(err);
}

function parseAmountJson(json: string): MoneyAmountJson {
  const parsed = JSON.parse(json) as MoneyAmountJson;
  return { currency: String(parsed.currency), amount: String(parsed.amount) };
}

function parseMetadata(json: string | null | undefined): Record<string, string> | undefined {
  if (!json) return undefined;
  const parsed = JSON.parse(json) as Record<string, unknown>;
  const out: Record<string, string> = {};
  for (const [key, value] of Object.entries(parsed)) {
    if (typeof value === "string") out[key] = value;
  }
  return Object.keys(out).length > 0 ? out : undefined;
}

function intentRowFromPrisma(
  row: EristackPaymentManagerPaymentIntentRow & PrismaIntentTimestamps,
): EristackPaymentManagerPaymentIntentRow {
  return {
    id: row.id,
    status: row.status,
    gateway: row.gateway,
    idempotencyKey: row.idempotencyKey,
    amountJson: row.amountJson,
    gatewayIntentId: row.gatewayIntentId,
    clientSecret: row.clientSecret,
    metadataJson: row.metadataJson,
    ownerId: row.ownerId,
    createdAt: fromPrismaTimestamp(row.createdAt) ?? "",
    updatedAt: fromPrismaTimestamp(row.updatedAt) ?? "",
  };
}

function eventRowFromPrisma(
  row: EristackPaymentManagerGatewayEventRow & { receivedAt: Date | string },
): EristackPaymentManagerGatewayEventRow {
  return {
    id: row.id,
    gateway: row.gateway,
    eventType: row.eventType,
    gatewayEventId: row.gatewayEventId,
    payloadJson: row.payloadJson,
    intentId: row.intentId,
    receivedAt: fromPrismaTimestamp(row.receivedAt) ?? "",
  };
}

function intentRowToRecord(row: EristackPaymentManagerPaymentIntentRow): PaymentIntent {
  return {
    id: row.id,
    status: row.status as PaymentIntentStatus,
    gateway: row.gateway,
    idempotencyKey: row.idempotencyKey,
    amount: parseAmountJson(row.amountJson),
    gatewayIntentId: row.gatewayIntentId ?? undefined,
    clientSecret: row.clientSecret ?? undefined,
    metadata: parseMetadata(row.metadataJson),
    ownerId: row.ownerId ?? undefined,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
  };
}

function eventRowToRecord(row: EristackPaymentManagerGatewayEventRow): GatewayEvent {
  return {
    id: row.id,
    gateway: row.gateway,
    eventType: row.eventType,
    gatewayEventId: row.gatewayEventId ?? undefined,
    payloadJson: row.payloadJson,
    intentId: row.intentId ?? undefined,
    receivedAt: row.receivedAt,
  };
}

export function createPrismaPaymentManagerStore(
  prisma: PaymentManagerPrismaClient,
  options?: PrismaPaymentManagerStoreOptions,
): PaymentManagerStore {
  const provider = resolvePrismaProvider(prisma, options?.provider);
  const writeIso = (iso: string) => toPrismaIsoTimestamp(iso, provider);
  const now = () => new Date().toISOString();

  return {
    async insertIntent(record) {
      const createdAt = record.createdAt ?? now();
      const updatedAt = record.updatedAt ?? createdAt;
      try {
        const created = await prisma.eristackPaymentManagerPaymentIntent.create({
          data: {
            id: record.id,
            status: record.status,
            gateway: record.gateway,
            idempotencyKey: record.idempotencyKey,
            amountJson: JSON.stringify(record.amount),
            gatewayIntentId: record.gatewayIntentId ?? null,
            clientSecret: record.clientSecret ?? null,
            metadataJson: record.metadata ? JSON.stringify(record.metadata) : null,
            ownerId: record.ownerId ?? null,
            createdAt: writeIso(createdAt),
            updatedAt: writeIso(updatedAt),
          },
        });
        return intentRowToRecord(intentRowFromPrisma(created));
      } catch (err) {
        if (isStoreUniqueViolation(err)) throw err;
        throw err;
      }
    },

    async updateIntent(id, patch) {
      const current = await this.getIntentById(id);
      if (!current) throw new Error(`Payment intent not found: ${id}`);
      const updated: PaymentIntent = {
        ...current,
        ...patch,
        amount: patch.amount ?? current.amount,
        updatedAt: patch.updatedAt ?? now(),
      };
      const row = await prisma.eristackPaymentManagerPaymentIntent.update({
        where: { id },
        data: {
          status: updated.status,
          amountJson: JSON.stringify(updated.amount),
          gatewayIntentId: updated.gatewayIntentId ?? null,
          clientSecret: updated.clientSecret ?? null,
          metadataJson: updated.metadata ? JSON.stringify(updated.metadata) : null,
          ownerId: updated.ownerId ?? null,
          updatedAt: writeIso(updated.updatedAt),
        },
      });
      return intentRowToRecord(intentRowFromPrisma(row));
    },

    async getIntentById(id) {
      const row = await prisma.eristackPaymentManagerPaymentIntent.findFirst({
        where: { id },
      });
      return row ? intentRowToRecord(intentRowFromPrisma(row)) : null;
    },

    async findIntentByGatewayIntentId(gateway, gatewayIntentId) {
      const row = await prisma.eristackPaymentManagerPaymentIntent.findFirst({
        where: { gateway, gatewayIntentId },
      });
      return row ? intentRowToRecord(intentRowFromPrisma(row)) : null;
    },

    async findIntentByIdempotencyKey(gateway, idempotencyKey) {
      const row = await prisma.eristackPaymentManagerPaymentIntent.findFirst({
        where: { gateway, idempotencyKey },
      });
      return row ? intentRowToRecord(intentRowFromPrisma(row)) : null;
    },

    async listIntents(input) {
      const where: { ownerId?: string; status?: string } = {};
      if (input?.ownerId) where.ownerId = input.ownerId;
      if (input?.status) where.status = input.status;
      const rows = await prisma.eristackPaymentManagerPaymentIntent.findMany({
        where: Object.keys(where).length > 0 ? where : undefined,
        orderBy: { createdAt: "desc" },
        take: input?.limit ?? 100,
        skip: input?.offset ?? 0,
      });
      return rows.map((row) => intentRowToRecord(intentRowFromPrisma(row)));
    },

    async findGatewayEventByGatewayEventId(gateway, gatewayEventId) {
      const row = await prisma.eristackPaymentManagerGatewayEvent.findFirst({
        where: { gateway, gatewayEventId },
      });
      return row ? eventRowToRecord(eventRowFromPrisma(row)) : null;
    },

    async appendGatewayEvent(event) {
      const receivedAt = event.receivedAt ?? now();
      try {
        const created = await prisma.eristackPaymentManagerGatewayEvent.create({
          data: {
            id: event.id,
            gateway: event.gateway,
            eventType: event.eventType,
            gatewayEventId: event.gatewayEventId ?? null,
            payloadJson: event.payloadJson,
            intentId: event.intentId ?? null,
            receivedAt: writeIso(receivedAt),
          },
        });
        return eventRowToRecord(eventRowFromPrisma(created));
      } catch (err) {
        if (isStoreUniqueViolation(err) && event.gatewayEventId) {
          const dup = await this.findGatewayEventByGatewayEventId(
            event.gateway,
            event.gatewayEventId,
          );
          if (dup) return dup;
        }
        throw err;
      }
    },

    async listGatewayEvents(intentId) {
      const rows = await prisma.eristackPaymentManagerGatewayEvent.findMany({
        where: { intentId },
        orderBy: { receivedAt: "desc" },
      });
      return rows.map((row) => eventRowToRecord(eventRowFromPrisma(row)));
    },
  };
}