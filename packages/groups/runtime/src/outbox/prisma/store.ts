import { isUniqueViolation, type PrismaClientLike } from "@eristack/prisma";
import type { EnqueueOutboxInput, OutboxMessage, OutboxStore } from "../core/types.js";
import { dateFromIso, isoFromPrisma } from "../../epoch/prisma/prisma-datetime.js";

export type EristackOutboxMessageRow = {
  id: string;
  aggregateType: string;
  aggregateId: string;
  messageType: string;
  payloadJson: string;
  idempotencyKey: string;
  status: string;
  attempts: number;
  lastError: string | null;
  createdAt: string;
  updatedAt: string;
};

export type EristackOutboxMessageDelegate = {
  findUnique(args: {
    where: { idempotencyKey: string };
  }): Promise<EristackOutboxMessageRow | null>;
  create(args: {
    data: {
      id: string;
      aggregateType: string;
      aggregateId: string;
      messageType: string;
      payloadJson: string;
      idempotencyKey: string;
      status: string;
      attempts: number;
      createdAt: Date | string;
      updatedAt: Date | string;
    };
  }): Promise<EristackOutboxMessageRow>;
  findMany(args: {
    where: { status: string };
    orderBy: { createdAt: "asc" };
    take: number;
  }): Promise<EristackOutboxMessageRow[]>;
  update(args: {
    where: { id: string };
    data: {
      status?: string;
      attempts?: number;
      lastError?: string | null;
      updatedAt: Date | string;
    };
  }): Promise<EristackOutboxMessageRow>;
};

export type OutboxPrismaClient = PrismaClientLike & {
  eristackOutboxMessage: EristackOutboxMessageDelegate;
};

function rowFromPrisma(row: {
  id: string;
  aggregateType: string;
  aggregateId: string;
  messageType: string;
  payloadJson: string;
  idempotencyKey: string;
  status: string;
  attempts: number;
  lastError: string | null;
  createdAt: Date | string;
  updatedAt: Date | string;
}): EristackOutboxMessageRow {
  return {
    id: row.id,
    aggregateType: row.aggregateType,
    aggregateId: row.aggregateId,
    messageType: row.messageType,
    payloadJson: row.payloadJson,
    idempotencyKey: row.idempotencyKey,
    status: row.status,
    attempts: row.attempts,
    lastError: row.lastError,
    createdAt: isoFromPrisma(row.createdAt) ?? "",
    updatedAt: isoFromPrisma(row.updatedAt) ?? "",
  };
}

function rowToMessage(row: EristackOutboxMessageRow): OutboxMessage {
  return {
    id: row.id,
    aggregateType: row.aggregateType,
    aggregateId: row.aggregateId,
    messageType: row.messageType,
    payloadJson: row.payloadJson,
    idempotencyKey: row.idempotencyKey,
    status: row.status as OutboxMessage["status"],
    attempts: row.attempts,
    lastError: row.lastError ?? undefined,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
  };
}

export function createPrismaOutboxStore(prisma: OutboxPrismaClient): OutboxStore {
  const t = prisma.eristackOutboxMessage;
  const now = () => new Date().toISOString();

  const store: OutboxStore = {
    async enqueue(input: EnqueueOutboxInput) {
      const stamp = now();
      try {
        const row = await t.create({
          data: {
            id: input.id,
            aggregateType: input.aggregateType,
            aggregateId: input.aggregateId,
            messageType: input.messageType,
            payloadJson: input.payloadJson,
            idempotencyKey: input.idempotencyKey,
            status: "pending",
            attempts: 0,
            createdAt: dateFromIso(stamp)!,
            updatedAt: dateFromIso(stamp)!,
          },
        });
        return rowToMessage(rowFromPrisma(row));
      } catch (err) {
        if (isUniqueViolation(err)) {
          const existing = await store.findByIdempotencyKey(input.idempotencyKey);
          if (existing) return existing;
        }
        throw err;
      }
    },
    async findByIdempotencyKey(idempotencyKey) {
      const row = await t.findUnique({ where: { idempotencyKey } });
      return row ? rowToMessage(rowFromPrisma(row)) : null;
    },
    async claimBatch(limit) {
      const rows = await t.findMany({
        where: { status: "pending" },
        orderBy: { createdAt: "asc" },
        take: limit,
      });
      const stamp = now();
      const out: OutboxMessage[] = [];
      for (const row of rows) {
        const attempts = row.attempts + 1;
        const updated = await t.update({
          where: { id: row.id },
          data: {
            status: "processing",
            attempts,
            updatedAt: dateFromIso(stamp)!,
          },
        });
        out.push(rowToMessage(rowFromPrisma(updated)));
      }
      return out;
    },
    async markProcessed(id) {
      await t.update({
        where: { id },
        data: { status: "processed", updatedAt: dateFromIso(now())! },
      });
    },
    async markFailed(id, errorMessage) {
      await t.update({
        where: { id },
        data: {
          status: "failed",
          lastError: errorMessage,
          updatedAt: dateFromIso(now())!,
        },
      });
    },
  };

  return store;
}