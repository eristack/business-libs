export class OutboxDuplicateKeyError extends Error {
  readonly code = "OUTBOX_DUPLICATE_KEY" as const;

  constructor(idempotencyKey: string) {
    super(`Outbox idempotency key already enqueued: ${idempotencyKey}`);
    this.name = "OutboxDuplicateKeyError";
  }
}

export class OutboxMessageIdInvalidError extends Error {
  readonly code = "OUTBOX_MESSAGE_ID_INVALID" as const;

  constructor(message: string) {
    super(message);
    this.name = "OutboxMessageIdInvalidError";
  }
}
