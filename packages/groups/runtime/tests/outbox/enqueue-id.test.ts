import { describe, expect, it } from "vitest";
import { createOutbox, createMemoryOutboxStore } from "../../src/outbox/index.js";

function enqueue(id: string) {
  return createOutbox(createMemoryOutboxStore()).enqueue({
    id,
    aggregateType: "invoice",
    aggregateId: "inv-1",
    messageType: "email",
    payloadJson: "{}",
    idempotencyKey: `k-${id || "empty"}`,
  });
}

describe("outbox enqueue id", () => {
  it("accepts an opaque slug and reads it back", async () => {
    const row = await enqueue("msg-job");
    expect(row.id).toBe("msg-job");
  });

  it.each([
    ["", "empty"],
    ["   ", "whitespace"],
    [" msg-job", "leading space"],
    ["msg-job ", "trailing space"],
    ["x".repeat(65), "longer than 64"],
  ])("rejects %s id (%s) with OUTBOX_MESSAGE_ID_INVALID", async (id) => {
    await expect(enqueue(id)).rejects.toMatchObject({
      code: "OUTBOX_MESSAGE_ID_INVALID",
    });
  });

  it("accepts a 64-character id", async () => {
    const id = "a".repeat(64);
    const row = await enqueue(id);
    expect(row.id).toBe(id);
  });
});
