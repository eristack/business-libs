import { createAbac, PolicyDeniedError } from "@eristack/access/abac";

const abac = createAbac();
abac.registerPolicy({
  id: "document.patch",
  evaluate: (ctx) => {
    const status = ctx.resource?.attrs?.status;
    if (status !== "locked") return true;
    return ctx.subject.attrs?.canUnlock === true;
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
      attrs: { canUnlock: false },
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
