import type { Express } from "express";
import { createRequirePermission } from "@eristack/access/rbac/express";
import type { AuthedRequest } from "@eristack/access/jwt-auth/express";
import type { Rbac } from "@eristack/access/rbac";
import { createFinancialLedger } from "@eristack/business/financial-ledger";
import { createDrizzleLedgerStore } from "@eristack/business/financial-ledger/drizzle";
import { wrapIdempotentHandler } from "@eristack/runtime/idempotency/express";
import {
  assertExpectedVersion,
  assertPostingPeriodOpen,
  assertPublished,
  ConflictVersionError,
  DocumentAlreadyPostedError,
  invoicePostingPairs,
  totalsByCurrency,
  type DocumentHeader,
} from "@{{project.name}}/domain";
import {
  ensureAccountingSeed,
  findDocumentById,
  findDocumentPost,
  insertDocumentPost,
  ledgerTables,
  listChartAccounts,
  listDocumentLines,
  loadFiscalCalendar,
  patchDocumentRow,
  withTransaction,
} from "@{{project.name}}/db";
import { mapDomainError, sendError } from "./errors.js";

type AccountingHttpCtx = {
  db: any;
  dialect: any;
  rbac: Rbac;
  requireAuth: any;
  idempotencyGuard: any;
  epoch: { bump: (scope: string) => Promise<unknown> };
};

function asDocument(row: {
  id: string;
  number: string;
  currency: string;
  status: string;
  version: number;
  lines: DocumentHeader["lines"];
}): DocumentHeader {
  return {
    currency: row.currency,
    id: row.id,
    lines: row.lines,
    number: row.number,
    status: row.status as DocumentHeader["status"],
    version: row.version,
  };
}

export async function bootAccounting(db: any) {
  await ensureAccountingSeed(db);
  return createFinancialLedger({
    store: createDrizzleLedgerStore({ db, tables: ledgerTables }),
  });
}

export function registerAccountingRoutes(
  app: Express,
  ctx: AccountingHttpCtx & { financialLedger: Awaited<ReturnType<typeof bootAccounting>> },
): void {
  const { db, dialect, rbac, requireAuth, idempotencyGuard, epoch, financialLedger } = ctx;

  app.post(
    "/documents/:id/post",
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
          scope: `user:${(req as AuthedRequest).auth!.subject}:POST /documents/${String(req.params.id)}/post`,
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
        const expectedVersion = Number(req.body?.expectedVersion);
        if (!Number.isInteger(expectedVersion)) {
          throw Object.assign(new Error("expectedVersion is required"), {
            status: 400,
            code: "VALIDATION_ERROR",
          });
        }
        const postingDate =
          typeof req.body?.postingDate === "string" && req.body.postingDate.trim()
            ? req.body.postingDate.trim()
            : new Date().toISOString().slice(0, 10);
        const current = await findDocumentById(db, String(req.params.id));
        if (!current) {
          throw Object.assign(new Error("Document not found"), {
            status: 404,
            code: "NOT_FOUND",
          });
        }
        const lines = await listDocumentLines(db, current.id);
        const document = asDocument({ ...current, lines });
        assertExpectedVersion(document, expectedVersion);
        assertPublished(document.status);
        const existingPost = await findDocumentPost(db, current.id);
        if (existingPost) {
          throw new DocumentAlreadyPostedError();
        }
        const calendar = await loadFiscalCalendar(db);
        assertPostingPeriodOpen(calendar, postingDate);
        const totals = totalsByCurrency(
          lines.map((line: { currency: string; total: string }) => ({
            currency: line.currency,
            total: line.total,
          })),
        );
        const pairs = invoicePostingPairs({
          documentId: current.id,
          postingDate,
          totals,
        });
        await withTransaction(db, dialect, async (tx) => {
          const raced = await findDocumentPost(tx, current.id);
          if (raced) throw new DocumentAlreadyPostedError();
          const txLedger = createFinancialLedger({
            store: createDrizzleLedgerStore({ db: tx, tables: ledgerTables }),
          });
          for (const pair of pairs) {
            const debitSnap = await txLedger.snapshot(
              pair.debit.accountId,
              pair.debit.currency,
            );
            const creditSnap = await txLedger.snapshot(
              pair.credit.accountId,
              pair.credit.currency,
            );
            await txLedger.post({
              ...pair.debit,
              openingBalance: debitSnap ? undefined : "0",
              idempotencyKey: `${idempotencyKey}:${pair.debit.currency}:debit`,
            });
            await txLedger.post({
              ...pair.credit,
              openingBalance: creditSnap ? undefined : "0",
              idempotencyKey: `${idempotencyKey}:${pair.credit.currency}:credit`,
            });
          }
          const updated = await patchDocumentRow(tx, {
            id: current.id,
            expectedVersion,
          });
          if (!updated) throw new ConflictVersionError();
          await insertDocumentPost(tx, {
            documentId: current.id,
            postingDate,
            postedAt: new Date().toISOString(),
          });
        });
        await epoch.bump("ledger");
        const stored = await findDocumentById(db, current.id);
        const storedLines = stored
          ? await listDocumentLines(db, stored.id)
          : lines;
        return {
          ...(stored ?? current),
          lines: storedLines,
          posted: true,
          postingDate,
          totals,
        };
      },
    ),
  );

  app.get("/ledger/accounts/:id/snapshot", requireAuth, async (req, res) => {
    try {
      const currency =
        typeof req.query.currency === "string" ? req.query.currency.trim() : "";
      if (!currency) {
        sendError(res, 400, "VALIDATION_ERROR", "currency is required");
        return;
      }
      const accountId = String(req.params.id);
      const accounts = await listChartAccounts(db);
      if (!accounts.some((row: { id: string }) => row.id === accountId)) {
        sendError(res, 404, "NOT_FOUND", "Account not found");
        return;
      }
      const snapshot = await financialLedger.snapshot(accountId, currency);
      res.json({
        accountId,
        currency,
        balance: snapshot?.balance ?? "0",
        sequence: snapshot?.sequence ?? 0,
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
  });

  app.get("/ledger/verify", requireAuth, async (_req, res) => {
    try {
      const accounts = await listChartAccounts(db);
      const currencies = ["IDR", "USD"];
      const results = [];
      for (const account of accounts as Array<{ id: string }>) {
        for (const currency of currencies) {
          const snapshot = await financialLedger.snapshot(account.id, currency);
          if (!snapshot) continue;
          const verified = await financialLedger.verify(account.id, currency);
          results.push({
            accountId: account.id,
            currency,
            ok: verified.ok,
          });
        }
      }
      const ok = results.every((row) => row.ok);
      res.json({ ok, results });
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
