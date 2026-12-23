import { OutboxMessageIdInvalidError } from "./errors.js";
import type { Outbox, OutboxHandlers, OutboxStore } from "./types.js";

const OUTBOX_MESSAGE_ID_MAX_LENGTH = 64;

function assertOutboxMessageId(id: string): void {
  if (
    id.length === 0 ||
    id.length > OUTBOX_MESSAGE_ID_MAX_LENGTH ||
    id !== id.trim()
  ) {
    throw new OutboxMessageIdInvalidError(
      `Outbox message id must be a non-empty trimmed string of at most ${OUTBOX_MESSAGE_ID_MAX_LENGTH} characters`,
    );
  }
}

export function createOutbox(store: OutboxStore): Outbox {
  return {
    async enqueue(input) {
      assertOutboxMessageId(input.id);
      return store.enqueue(input);
    },
    async processBatch(limit, handlers) {
      const batch = await store.claimBatch(limit);
      let processed = 0;
      for (const message of batch) {
        const handler = handlers[message.messageType];
        if (!handler) {
          await store.markFailed(message.id, `No handler for ${message.messageType}`);
          continue;
        }
        try {
          await handler(message);
          await store.markProcessed(message.id);
          processed += 1;
        } catch (err) {
          const msg = err instanceof Error ? err.message : String(err);
          await store.markFailed(message.id, msg);
        }
      }
      return processed;
    },
  };
}

export type { OutboxHandlers };
