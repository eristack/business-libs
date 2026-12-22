import type { Express } from "express";
import express from "express";
import { createRequirePermission } from "@eristack/access/rbac/express";
import type { AuthedRequest } from "@eristack/access/jwt-auth/express";
import type { Rbac } from "@eristack/access/rbac";
import { createPaymentManager } from "@eristack/payments/payment-manager";
import { createDrizzlePaymentManagerStore } from "@eristack/payments/payment-manager/drizzle";
import { generateEntityId } from "@eristack/primitives/entity-id";
import { findPanLikeStringPaths } from "@eristack/primitives/payment-instrument";
import { wrapIdempotentHandler } from "@eristack/runtime/idempotency/express";
import {
  assertPublishedForSettlement,
  assertSettlementFits,
  documentPaymentSnapshot,
  parsePaymentAmount,
} from "@{{project.name}}/domain";
import {
  findDocumentById,
  findSettlementByIntentId,
  insertDocumentSettlement,
  listDocumentLines,
  listDocumentSettlements,
  paymentManagerTables,
  withTransaction,
} from "@{{project.name}}/db";
import { mapDomainError, requireEnv, sendError } from "./errors.js";
import { createStubPaymentDriver } from "./stub-payment-driver.js";

function headerGetter(req: express.Request) {
  return {
    get(name: string): string | null {
      const value = req.header(name);
      return value ?? null;
    },
  };
}

export function bootPayments(ctx: {
  db: any;
  dialect: any;
  epoch: { bump: (scope: string) => Promise<unknown> };
}) {
  const { db, dialect, epoch } = ctx;
  const paymentManager = createPaymentManager({
    store: createDrizzlePaymentManagerStore({
      db,
      tables: paymentManagerTables,
    }),
    drivers: {
      stub: createStubPaymentDriver({
        webhookSecret: requireEnv("PAYMENTS_WEBHOOK_SECRET"),
      }),
    },
  });

async function paymentView(documentId: string, lines: Array<{ currency: string; total: string }>) {
  const settlements = await listDocumentSettlements(db, documentId);
  return documentPaymentSnapshot({
    lines: lines.map((line) => ({ currency: line.currency, total: line.total })),
    settlements: settlements.map((row: { currency: string; amount: string }) => ({
      currency: row.currency,
      amount: row.amount,
    })),
  });
}

async function applySucceededIntent(intent: {
  id: string;
  status: string;
  amount: { currency: string; amount: string };
  metadata?: Record<string, string>;
}) {
  if (intent.status !== "succeeded") return;
  const documentId = intent.metadata?.documentId;
  if (!documentId) return;
  const existing = await findSettlementByIntentId(db, intent.id);
  if (existing) return existing;
  const current = await findDocumentById(db, documentId);
  if (!current) return;
  const lines = await listDocumentLines(db, current.id);
  assertPublishedForSettlement(current.status);
  await withTransaction(db, dialect, async (tx) => {
    const raced = await findSettlementByIntentId(tx, intent.id);
    if (raced) return;
    const settlements = await listDocumentSettlements(tx, current.id);
    const snapshot = documentPaymentSnapshot({
      lines: lines.map((line: { currency: string; total: string }) => ({
        currency: line.currency,
        total: line.total,
      })),
      settlements: settlements.map((row: { currency: string; amount: string }) => ({
        currency: row.currency,
        amount: row.amount,
      })),
    });
    assertSettlementFits(snapshot.outstanding, intent.amount);
    await insertDocumentSettlement(tx, {
      id: generateEntityId(),
      documentId: current.id,
      intentId: intent.id,
      currency: intent.amount.currency,
      amount: intent.amount.amount,
      createdAt: new Date().toISOString(),
    });
  });
  await epoch.bump("documents");
  return findSettlementByIntentId(db, intent.id);
}

  return { paymentManager, paymentView, applySucceededIntent };
}

export function registerPaymentsWebhook(
  app: Express,
  ctx: {
    db: any;
    paymentManager: ReturnType<typeof createPaymentManager>;
    paymentView: (documentId: string, lines: Array<{ currency: string; total: string }>) => Promise<any>;
    applySucceededIntent: (intent: any) => Promise<unknown>;
  },
): void {
  const { db, paymentManager, paymentView, applySucceededIntent } = ctx;
app.post(
  "/payments/webhooks/:gateway",
  express.raw({ type: "application/json" }),
  async (req, res) => {
    try {
      const rawBody = Buffer.isBuffer(req.body)
        ? req.body
        : Buffer.from(typeof req.body === "string" ? req.body : "");
      const handled = await paymentManager.handleWebhook({
        gateway: String(req.params.gateway),
        rawBody,
        headers: headerGetter(req),
      });
      if (handled.intent) {
        await applySucceededIntent(handled.intent);
      }
      const documentId = handled.intent?.metadata?.documentId;
      const document = documentId ? await findDocumentById(db, documentId) : null;
      const lines = document ? await listDocumentLines(db, document.id) : [];
      const snapshot = document ? await paymentView(document.id, lines) : undefined;
      res.json({
        event: handled.event,
        intent: handled.intent ?? null,
        document: document
          ? { ...document, lines, ...snapshot }
          : null,
      });
    } catch (error) {
      if (!mapDomainError(error, res)) {
        sendError(
          res,
          500,
          "INTERNAL_ERROR",
          error instanceof Error ? error.message : "Internal error",
        );
      }
    }
  },
);}

export function registerPaymentsRoutes(
  app: Express,
  ctx: {
    db: any;
    rbac: Rbac;
    requireAuth: any;
    idempotencyGuard: any;
    paymentManager: ReturnType<typeof createPaymentManager>;
    paymentView: (documentId: string, lines: Array<{ currency: string; total: string }>) => Promise<any>;
  },
): void {
  const { db, rbac, requireAuth, idempotencyGuard, paymentManager, paymentView } = ctx;
app.post(
  "/documents/:id/payments",
  requireAuth,
  createRequirePermission({
    rbac,
    permission: "documents.write",
    getSubject: (req) => (req as AuthedRequest).auth?.subject,
  }),
  wrapIdempotentHandler(
    {
      guard: idempotencyGuard,
      scopeFromReq: (req) => ({
        scope: `user:${(req as AuthedRequest).auth!.subject}:POST /documents/${String(req.params.id)}/payments`,
      }),
    },
    async (req) => {
      const idempotencyKey = req.header("Idempotency-Key")?.trim() ?? "";
      if (!idempotencyKey) {
        throw Object.assign(new Error("Idempotency-Key is required"), {
          status: 400,
          code: "VALIDATION_ERROR",
        });
      }
      const panHits = findPanLikeStringPaths(req.body);
      if (panHits.length > 0) {
        throw Object.assign(new Error("Raw card numbers are not accepted"), {
          status: 400,
          code: "VALIDATION_ERROR",
        });
      }
      const current = await findDocumentById(db, String(req.params.id));
      if (!current) {
        throw Object.assign(new Error("Document not found"), {
          status: 404,
          code: "NOT_FOUND",
        });
      }
      const lines = await listDocumentLines(db, current.id);
      assertPublishedForSettlement(current.status);
      const amount = parsePaymentAmount(req.body?.amount);
      const snapshot = await paymentView(current.id, lines);
      assertSettlementFits(snapshot.outstanding, amount);
      const gateway =
        typeof req.body?.gateway === "string" && req.body.gateway.trim()
          ? req.body.gateway.trim()
          : "stub";
      const intent = await paymentManager.createIntent({
        gateway,
        amount,
        idempotencyKey,
        ownerId: (req as AuthedRequest).auth?.subject,
        metadata: { documentId: current.id },
      });
      return {
        intent,
        documentId: current.id,
        amount: intent.amount,
      };
    },
  ),
);

app.get("/payments/intents/:id", requireAuth, async (req, res) => {
  try {
    const intent = await paymentManager.getIntent(String(req.params.id));
    res.json(intent);
  } catch (error) {
    if (!mapDomainError(error, res)) {
      sendError(
        res,
        500,
        "INTERNAL_ERROR",
        error instanceof Error ? error.message : "Internal error",
      );
    }
  }
});
}
