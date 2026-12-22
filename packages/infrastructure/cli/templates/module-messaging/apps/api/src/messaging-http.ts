import type { Express } from "express";
import { createCommsHub } from "@eristack/messaging/comms";
import { createDrizzleCommsStore } from "@eristack/messaging/comms/drizzle";
import { createMemoryCommsDriver } from "@eristack/messaging/comms/testing";
import { generateEntityId } from "@eristack/primitives/entity-id";
import { createOutbox } from "@eristack/runtime/outbox";
import { createDrizzleOutboxStore } from "@eristack/runtime/outbox/drizzle";
import {
  DOCUMENT_PUBLISHED_MESSAGE_TYPE,
  documentTotalAmount,
  renderDocumentPublishedEmail,
} from "@{{project.name}}/domain";
import {
  appSchema,
  listCommsMessages,
  listOutboxMessages,
} from "@{{project.name}}/db";

export function bootMessaging(ctx: { db: any; outbox: ReturnType<typeof createOutbox> }) {
  const { db, outbox } = ctx;
  const commsHub = createCommsHub({
    store: createDrizzleCommsStore({ db, tables: appSchema.comms }),
    drivers: { memory: createMemoryCommsDriver("memory") },
  });

  async function deliverOutbox(): Promise<number> {
    return outbox.processBatch(50, {
      "document.created": async () => {},
      [DOCUMENT_PUBLISHED_MESSAGE_TYPE]: async (message) => {
        const payload = JSON.parse(message.payloadJson) as {
          currency: string;
          customerId: string;
          number: string;
          to: string;
          total: string;
        };
        const rendered = renderDocumentPublishedEmail({
          currency: payload.currency,
          customerId: payload.customerId,
          number: payload.number,
          total: payload.total,
        });
        await commsHub.send({
          channel: "email",
          html: rendered.html,
          idempotencyKey: `outbox:${message.id}`,
          metadata: { html: rendered.html, text: rendered.text },
          subject: rendered.subject,
          text: rendered.text,
          to: payload.to,
          vendor: "memory",
        });
      },
    });
  }

  return { deliverOutbox };
}

export async function enqueuePublishedDocumentEmail(input: {
  tx: any;
  patched: any;
  current: any;
  lines: Array<{ currency: string; total: string }>;
  nextStatus: string | undefined;
  action: unknown;
}): Promise<void> {
  const { tx, patched, current, lines, nextStatus, action } = input;
  const req = { body: { action } };
        if (nextStatus === "published" || req.body?.action === "publish") {
          const total = documentTotalAmount(lines, current.currency);
          const txOutbox = createOutbox(
            createDrizzleOutboxStore({ db: tx, tables: appSchema.outbox }),
          );
          await txOutbox.enqueue({
            aggregateId: patched.id,
            aggregateType: "document",
            id: generateEntityId(),
            idempotencyKey: `document.published:${patched.id}`,
            messageType: DOCUMENT_PUBLISHED_MESSAGE_TYPE,
            payloadJson: JSON.stringify({
              currency: patched.currency,
              customerId: current.customerId,
              documentId: patched.id,
              number: patched.number,
              to: `${current.customerId}@example.com`,
              total,
            }),
          });
        }
}

export function registerMessagingRoutes(
  app: Express,
  ctx: {
    db: any;
    requireAuth: any;
    deliverOutbox: () => Promise<number>;
  },
): void {
  const { db, requireAuth, deliverOutbox } = ctx;
app.get("/outbox", requireAuth, async (_req, res) => {
  const rows = await listOutboxMessages(db);
  res.json({ items: rows });
});

app.post("/outbox/deliver", requireAuth, async (_req, res) => {
  const processed = await deliverOutbox();
  res.json({ processed });
});

app.get("/comms/messages", requireAuth, async (_req, res) => {
  const rows = await listCommsMessages(db);
  res.json({
    items: rows.map((row: Record<string, unknown>) => {
      const metadata =
        typeof row.metadataJson === "string" && row.metadataJson
          ? (JSON.parse(row.metadataJson) as Record<string, unknown>)
          : {};
      return { ...row, metadata };
    }),
  });
});
}
