import { isUniqueViolation, type PrismaClientLike } from "@eristack/prisma";
import { isCommsUniqueViolation } from "../core/duplicate-key.js";
import type { CommsDeliveryEventRecord, CommsMessageRecord, CommsStore } from "../core/types.js";

export type EristackCommsMessageRow = {
  id: string;
  channel: string;
  vendor: string;
  idempotencyKey: string;
  status: string;
  to: string;
  subject: string | null;
  providerMessageId: string | null;
  metadataJson: string | null;
  createdAt: string;
  updatedAt: string;
};

export type EristackCommsDeliveryEventRow = {
  id: string;
  vendor: string;
  eventType: string;
  providerEventId: string | null;
  messageId: string | null;
  payloadJson: string;
  receivedAt: string;
};

export type EristackCommsMessageDelegate = {
  findFirst(args: {
    where:
      | { id: string }
      | { vendor: string; idempotencyKey: string }
      | { vendor: string; providerMessageId: string };
  }): Promise<EristackCommsMessageRow | null>;
  create(args: { data: EristackCommsMessageRow }): Promise<EristackCommsMessageRow>;
  update(args: {
    where: { id: string };
    data: Partial<Pick<EristackCommsMessageRow, "status" | "providerMessageId" | "updatedAt">>;
  }): Promise<EristackCommsMessageRow>;
};

export type EristackCommsDeliveryEventDelegate = {
  findFirst(args: {
    where: { vendor: string; providerEventId: string };
  }): Promise<EristackCommsDeliveryEventRow | null>;
  create(args: { data: EristackCommsDeliveryEventRow }): Promise<EristackCommsDeliveryEventRow>;
};

export type CommsPrismaClient = PrismaClientLike & {
  eristackCommsMessage: EristackCommsMessageDelegate;
  eristackCommsDeliveryEvent: EristackCommsDeliveryEventDelegate;
};

function isStoreUniqueViolation(err: unknown): boolean {
  return isUniqueViolation(err) || isCommsUniqueViolation(err);
}

function rowToMessage(row: EristackCommsMessageRow): CommsMessageRecord {
  return {
    id: row.id,
    channel: row.channel as CommsMessageRecord["channel"],
    vendor: row.vendor,
    idempotencyKey: row.idempotencyKey,
    status: row.status as CommsMessageRecord["status"],
    to: row.to,
    subject: row.subject ?? undefined,
    providerMessageId: row.providerMessageId ?? undefined,
    metadataJson: row.metadataJson ?? undefined,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
  };
}

function rowToDeliveryEvent(row: EristackCommsDeliveryEventRow): CommsDeliveryEventRecord {
  return {
    id: row.id,
    vendor: row.vendor,
    eventType: row.eventType,
    providerEventId: row.providerEventId ?? undefined,
    messageId: row.messageId ?? undefined,
    payloadJson: row.payloadJson,
    receivedAt: row.receivedAt,
  };
}

export function createPrismaCommsStore(prisma: CommsPrismaClient): CommsStore {
  return {
    async findMessageByIdempotencyKey(vendor, idempotencyKey) {
      const row = await prisma.eristackCommsMessage.findFirst({
        where: { vendor, idempotencyKey },
      });
      return row ? rowToMessage(row) : null;
    },

    async insertMessage(input) {
      const now = new Date().toISOString();
      try {
        const row = await prisma.eristackCommsMessage.create({
          data: {
            id: input.id,
            channel: input.channel,
            vendor: input.vendor,
            idempotencyKey: input.idempotencyKey,
            status: input.status,
            to: input.to,
            subject: input.subject ?? null,
            providerMessageId: input.providerMessageId ?? null,
            metadataJson: input.metadataJson ?? null,
            createdAt: now,
            updatedAt: now,
          },
        });
        return rowToMessage(row);
      } catch (err) {
        if (isStoreUniqueViolation(err)) throw err;
        throw err;
      }
    },

    async getMessageById(id) {
      const row = await prisma.eristackCommsMessage.findFirst({ where: { id } });
      return row ? rowToMessage(row) : null;
    },

    async updateMessage(id, patch) {
      const now = new Date().toISOString();
      await prisma.eristackCommsMessage.update({
        where: { id },
        data: {
          ...(patch.status ? { status: patch.status } : {}),
          ...(patch.providerMessageId ? { providerMessageId: patch.providerMessageId } : {}),
          updatedAt: now,
        },
      });
      const row = await this.getMessageById(id);
      if (!row) throw new Error(`missing message ${id}`);
      return row;
    },

    async findDeliveryEventByProviderEventId(vendor, providerEventId) {
      const row = await prisma.eristackCommsDeliveryEvent.findFirst({
        where: { vendor, providerEventId },
      });
      return row ? rowToDeliveryEvent(row) : null;
    },

    async appendDeliveryEvent(input) {
      const receivedAt = new Date().toISOString();
      try {
        const row = await prisma.eristackCommsDeliveryEvent.create({
          data: {
            id: input.id,
            vendor: input.vendor,
            eventType: input.eventType,
            providerEventId: input.providerEventId ?? null,
            messageId: input.messageId ?? null,
            payloadJson: input.payloadJson,
            receivedAt,
          },
        });
        return rowToDeliveryEvent(row);
      } catch (err) {
        if (isStoreUniqueViolation(err) && input.providerEventId) {
          const dup = await this.findDeliveryEventByProviderEventId(
            input.vendor,
            input.providerEventId,
          );
          if (dup) return dup;
        }
        throw err;
      }
    },

    async findMessageByProviderId(vendor, providerMessageId) {
      const row = await prisma.eristackCommsMessage.findFirst({
        where: { vendor, providerMessageId },
      });
      return row ? rowToMessage(row) : null;
    },
  };
}