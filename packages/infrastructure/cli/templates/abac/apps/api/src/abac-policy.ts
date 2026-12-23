import { createAbac, PolicyDeniedError } from "@eristack/access/abac";

/** Published and cancelled documents are closed. */
const CLOSED = new Set(["cancelled", "published"]);

const abac = createAbac();
abac.registerPolicy({
  id: "document.patch",
  evaluate: (ctx) => {
    const status = ctx.resource?.attrs?.status;
    if (typeof status !== "string" || !CLOSED.has(status)) return true;
    return ctx.subject.attrs?.canReopen === true;
  },
});

export async function authorizeDocumentPatch(input: {
  subject: string;
  documentId: string;
  status: string;
}): Promise<void> {
  await abac.authorize("document.patch", {
    subject: {
      id: input.subject,
      // Load this from your users or roles when someone may reopen a document.
      attrs: { canReopen: false },
    },
    resource: {
      type: "document",
      id: input.documentId,
      attrs: { status: input.status },
    },
    action: "patch",
  });
}

export { PolicyDeniedError };
