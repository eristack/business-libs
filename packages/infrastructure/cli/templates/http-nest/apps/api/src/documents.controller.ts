import {
  Body,
  Controller,
  Get,
  Headers,
  HttpCode,
  HttpException,
  Inject,
  Param,
  Patch,
  Post,
  Query,
  Req,
  UseGuards,
  UseInterceptors,
} from "@nestjs/common";
import { JwtAuthGuard } from "@eristack/access/jwt-auth/nest";
import type { Pbac } from "@eristack/access/pbac";
import { RequirePermission } from "@eristack/access/rbac/nest";
import { createDocNumber } from "@eristack/business/doc-number";
import {
  createDrizzleFormatStore,
  createDrizzleSequenceStore,
} from "@eristack/business/doc-number/drizzle";
import { generateEntityId } from "@eristack/primitives/entity-id";
import type { DataGridQuery } from "@eristack/runtime/data-grid";
import {
  columnsFromSource,
  executeDrizzleList,
} from "@eristack/runtime/data-grid/drizzle";
import { parseDataGridNestQuery } from "@eristack/runtime/data-grid/nest";
import {
  toDataGridBody,
  toDataGridErrorResponse,
} from "@eristack/runtime/data-grid/rest";
import type { Epoch } from "@eristack/runtime/epoch";
import { AppIdempotencyInterceptor } from "./idempotency.interceptor.js";
import type { Outbox } from "@eristack/runtime/outbox";
import {
  ConflictVersionError,
  createDocument,
  transitionDocument,
  type DocumentHeader,
} from "@{{project.name}}/domain";
import {
  appSchema,
  documentGridSchema,
  documentLineGridSchema,
  documentLines,
  ensureDocumentFormat,
  findDocumentById,
  findDocumentByIdempotencyKey,
  insertDocument,
  isUniqueViolation,
  listDocumentLines,
  patchDocumentRow,
  withTransaction,
  type AppDatabaseBoot,
} from "@{{project.name}}/db";
import type { Request } from "express";
import { AppRbacGuard } from "./rbac.guard.js";
import { APP_DATABASE, APP_EPOCH, APP_OUTBOX, APP_PBAC } from "./tokens.js";
// @eristack:imports

type AuthedRequest = Request & { auth?: { subject?: string } };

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

@Controller()
@UseGuards(JwtAuthGuard, AppRbacGuard)
export class DocumentsController {
  constructor(
    @Inject(APP_DATABASE) private readonly boot: AppDatabaseBoot,
    @Inject(APP_EPOCH) private readonly epoch: Epoch,
    @Inject(APP_OUTBOX) private readonly outbox: Outbox,
    @Inject(APP_PBAC) private readonly pbac: Pbac,
  ) {}

  @Get("documents")
  @RequirePermission("documents.read")
  async listDocuments(@Query() query: Record<string, string | string[] | undefined>) {
    try {
      const parsed: DataGridQuery = parseDataGridNestQuery(query, documentGridSchema);
      const source = this.boot.db
        .select({
          id: appSchema.documents.id,
          number: appSchema.documents.number,
          status: appSchema.documents.status,
          currency: appSchema.documents.currency,
          version: appSchema.documents.version,
        })
        .from(appSchema.documents)
        .as("document_grid");
      const result = await executeDrizzleList({
        dialect: this.boot.dialect,
        db: this.boot.db,
        source,
        query: parsed,
        schema: documentGridSchema,
        columns: columnsFromSource(source, documentGridSchema),
      });
      return toDataGridBody(result);
    } catch (error) {
      const mapped = toDataGridErrorResponse(error);
      throw new HttpException(mapped.body, mapped.status);
    }
  }

  @Get("document-lines")
  async listDocumentLinesGrid(
    @Query() query: Record<string, string | string[] | undefined>,
  ) {
    try {
      const parsed: DataGridQuery = parseDataGridNestQuery(
        query,
        documentLineGridSchema,
      );
      const source = this.boot.db
        .select({
          documentId: documentLines.documentId,
          quantity: documentLines.quantity,
          unitPriceAmount: documentLines.unitPriceAmount,
          grossAmount: documentLines.grossAmount,
          currency: documentLines.currency,
        })
        .from(documentLines)
        .as("document_line_grid");
      const result = await executeDrizzleList({
        dialect: this.boot.dialect,
        db: this.boot.db,
        source,
        query: parsed,
        schema: documentLineGridSchema,
        columns: columnsFromSource(source, documentLineGridSchema),
      });
      return toDataGridBody(result);
    } catch (error) {
      const mapped = toDataGridErrorResponse(error);
      throw new HttpException(mapped.body, mapped.status);
    }
  }

  @Get("documents/:id")
  async getDocument(@Param("id") id: string) {
    const row = await findDocumentById(this.boot.db, id);
    if (!row) {
      throw new HttpException(
        { error: { code: "NOT_FOUND", message: "Document not found" } },
        404,
      );
    }
    const lines = await listDocumentLines(this.boot.db, row.id);
    return { ...row, lines };
  }

  @Post("documents")
  @HttpCode(200)
  @RequirePermission("documents.write")
  @UseInterceptors(AppIdempotencyInterceptor)
  async create(
    @Req() req: AuthedRequest,
    @Headers("idempotency-key") idempotencyHeader: string | undefined,
    @Body()
    body: {
      currency?: unknown;
      customerId?: unknown;
      lines?: unknown;
      scope?: unknown;
    },
  ) {
    const idempotencyKey = idempotencyHeader?.trim() ?? "";
    if (!idempotencyKey) {
      throw new HttpException(
        {
          error: {
            code: "VALIDATION_ERROR",
            message: "Idempotency-Key is required",
          },
        },
        400,
      );
    }
    const existing = await findDocumentByIdempotencyKey(
      this.boot.db,
      idempotencyKey,
    );
    if (existing) {
      const lines = await listDocumentLines(this.boot.db, existing.id);
      return { ...existing, lines };
    }
    const currency = typeof body?.currency === "string" ? body.currency : "USD";
    const customerId =
      typeof body?.customerId === "string" ? body.customerId : "walk-in";
    const lines = Array.isArray(body?.lines) ? body.lines : [];
    try {
      const created = await withTransaction(
        this.boot.db,
        this.boot.dialect,
        async (tx) => {
          const raced = await findDocumentByIdempotencyKey(tx, idempotencyKey);
          if (raced) return raced;
          await ensureDocumentFormat(tx, this.boot.dialect);
          const docNumber = createDocNumber({
            formats: createDrizzleFormatStore({
              dialect: this.boot.dialect,
              db: tx,
              table: appSchema.docNumberFormats,
            }),
            sequences: createDrizzleSequenceStore({
              dialect: this.boot.dialect,
              db: tx,
              table: appSchema.docNumberSequences,
            }),
          });
          return createDocument(
            { currency, lines, scope: typeof body?.scope === "string" ? body.scope : undefined },
            {
              docNumber,
              runInTransaction: async (work) =>
                work({
                  insert: (document) =>
                    insertDocument(tx, {
                      ...document,
                      customerId,
                      idempotencyKey,
                    }),
                }),
            },
          );
        },
      );
      const stored = await findDocumentById(this.boot.db, created.id);
      const storedLines = stored
        ? await listDocumentLines(this.boot.db, stored.id)
        : created.lines;
      await this.epoch.bump("documents");
      await this.outbox.enqueue({
        id: generateEntityId(),
        aggregateType: "document",
        aggregateId: created.id,
        messageType: "document.created",
        payloadJson: JSON.stringify({ id: created.id, number: created.number }),
        idempotencyKey,
      });
      return { ...(stored ?? created), lines: storedLines };
    } catch (error) {
      if (isUniqueViolation(error)) {
        const winner = await findDocumentByIdempotencyKey(
          this.boot.db,
          idempotencyKey,
        );
        if (winner) {
          const winnerLines = await listDocumentLines(this.boot.db, winner.id);
          return { ...winner, lines: winnerLines };
        }
      }
      throw error;
    }
  }

  @Patch("documents/:id")
  @RequirePermission("documents.write")
  async patch(
    @Req() req: AuthedRequest,
    @Param("id") id: string,
    @Body()
    body: { expectedVersion?: unknown; action?: unknown },
  ) {
    const expectedVersion = Number(body?.expectedVersion);
    if (!Number.isInteger(expectedVersion)) {
      throw new HttpException(
        {
          error: {
            code: "VALIDATION_ERROR",
            message: "expectedVersion is required",
          },
        },
        400,
      );
    }
    const action = typeof body?.action === "string" ? body.action : "";
    if (!action) {
      throw new HttpException(
        { error: { code: "VALIDATION_ERROR", message: "action is required" } },
        400,
      );
    }
    const current = await findDocumentById(this.boot.db, id);
    if (!current) {
      throw new HttpException(
        { error: { code: "NOT_FOUND", message: "Document not found" } },
        404,
      );
    }
    const lines = await listDocumentLines(this.boot.db, current.id);
    // @eristack:document-patch
    // The client names the step. The domain decides which status it leads to.
    const next = await transitionDocument(
      this.pbac,
      asDocument({ ...current, lines }),
      action,
      expectedVersion,
    );
    const updated = await patchDocumentRow(this.boot.db, {
      id: current.id,
      expectedVersion,
      status: next.status,
    });
    if (!updated) {
      throw new ConflictVersionError();
    }
    await this.epoch.bump("documents");
    const nextLines = await listDocumentLines(this.boot.db, updated.id);
    return { ...updated, lines: nextLines };
  }
}
