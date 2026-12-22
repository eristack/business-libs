import { createPbac, type Pbac } from "@eristack/access/pbac";
import {
  createDocNumber,
  type DocNumberApi,
} from "@eristack/business/doc-number";
import {
  publicationGraph,
  registerTransitionGraph,
  transitionPolicyId,
} from "@eristack/business/doc-transitions";
import {
  calculateLine,
  type CalculatedLine,
} from "@eristack/business/qups";
import { generateEntityId } from "@eristack/primitives/entity-id";
import { Money } from "@eristack/primitives/money";

export type DocumentLineInput = {
  currency: string;
  quantity: string;
  taxRatePercent?: string;
  unitPrice: string;
};

export type DocumentHeader = {
  currency: string;
  id: string;
  lines: CalculatedLine[];
  number: string;
  status: "cancelled" | "draft" | "published" | "submitted";
  version: number;
};

export type CreateDocumentInput = {
  currency: string;
  lines: DocumentLineInput[];
  scope?: string;
};

export type DocumentStore = {
  insert(document: DocumentHeader): Promise<DocumentHeader>;
};

export class ConflictVersionError extends Error {
  readonly code = "CONFLICT_VERSION";

  constructor() {
    super("Document version does not match expectedVersion");
    this.name = "ConflictVersionError";
  }
}

const PUBLICATION_NEXT: Record<
  string,
  Partial<Record<string, DocumentHeader["status"]>>
> = {
  draft: { cancel: "cancelled", submit: "submitted" },
  submitted: { cancel: "cancelled", publish: "published", reject: "draft" },
};

/** Price a line with string amounts. `19.99` stays a decimal string. */
export function calculateDocumentLine(input: DocumentLineInput): CalculatedLine {
  const unitPrice = Money.of(input.unitPrice, input.currency);
  return calculateLine({
    currency: input.currency,
    quantity: input.quantity,
    round: true,
    taxRatePercent: input.taxRatePercent,
    truth: "quantity+unitPrice",
    unitPrice: unitPrice.amountString(),
  });
}

export function assertExpectedVersion(
  document: DocumentHeader,
  expectedVersion: number,
): void {
  if (document.version !== expectedVersion) {
    throw new ConflictVersionError();
  }
}

export function createDocumentPbac(): Pbac {
  const pbac = createPbac();
  registerTransitionGraph(pbac, {
    entityKey: "document",
    graph: publicationGraph,
  });
  return pbac;
}

/**
 * Allocate the document number with `next()` inside the insert transaction.
 * Persistence adapters supply `runInTransaction` and the doc-number stores.
 */
export async function createDocument(
  input: CreateDocumentInput,
  deps: {
    docNumber: DocNumberApi;
    runInTransaction: <T>(work: (store: DocumentStore) => Promise<T>) => Promise<T>;
  },
): Promise<DocumentHeader> {
  const lines = input.lines.map(calculateDocumentLine);
  return deps.runInTransaction(async (store) => {
    const allocated = await deps.docNumber.next({
      entityKey: "document",
      scope: input.scope,
    });
    return store.insert({
      currency: input.currency,
      id: generateEntityId(),
      lines,
      number: allocated.value,
      status: "draft",
      version: 1,
    });
  });
}

export async function transitionDocument(
  pbac: Pbac,
  document: DocumentHeader,
  action: string,
  expectedVersion: number,
): Promise<DocumentHeader> {
  assertExpectedVersion(document, expectedVersion);
  await pbac.authorize(transitionPolicyId("document", publicationGraph.id), {
    action,
    document,
  });
  const nextStatus = PUBLICATION_NEXT[document.status]?.[action];
  if (!nextStatus) {
    throw new Error(`No publication mapping for ${document.status} + ${action}`);
  }
  return {
    ...document,
    status: nextStatus,
    version: document.version + 1,
  };
}

export { createDocNumber };
