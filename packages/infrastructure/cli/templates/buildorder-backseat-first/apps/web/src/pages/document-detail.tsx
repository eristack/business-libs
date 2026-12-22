import { calculateLine } from "@eristack/business/qups";
import { DocActionBar, DocDetailHeading, DocShell } from "@eristack/ui/doc-shell";
import { LineGrid } from "@eristack/ui/line-grid";
import { BusinessPolicyGate, Can } from "@eristack/ui/policy-ui";
import { useQuery } from "@tanstack/react-query";
import { apiJson } from "../api.js";
import { t, type AppLocale } from "../i18n.js";
import type { DocumentDetail } from "../schema.js";

export function DocumentDetailPage({
  id,
  locale,
}: {
  id: string;
  locale: AppLocale;
}) {
  const query = useQuery({
    queryKey: ["document", id],
    queryFn: () => apiJson<DocumentDetail>(`/documents/${id}`),
  });
  const document = query.data;
  const source = document?.lines[0];
  const line = source
    ? calculateLine({
        truth: "quantity+unitPrice",
        currency: source.currency,
        quantity: source.quantity,
        unitPrice: source.unitPrice,
      })
    : null;

  async function submit() {
    if (!document) return;
    await apiJson(`/documents/${document.id}`, {
      method: "PATCH",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        expectedVersion: document.version,
        action: "submit",
      }),
    });
    await query.refetch();
  }

  return (
    <DocShell
      header={
        <DocDetailHeading
          documentNumber={document?.number ?? id}
          status={document?.status}
          context={document?.currency}
        />
      }
      actions={
        <DocActionBar
          trailing={
            <Can permission="documents.write" allowed>
              <BusinessPolicyGate
                policyId="document:publication"
                allowed={document?.status === "draft"}
                fallback={<span>{t(locale, "document.policyDenied")}</span>}
              >
                <button type="button" onClick={() => void submit()}>
                  {t(locale, "document.submit")}
                </button>
              </BusinessPolicyGate>
            </Can>
          }
        />
      }
    >
      {query.isError ? <p role="alert">{query.error.message}</p> : null}
      {document?.lines.map((item, index) => (
        <p key={`${item.currency}-${index}`}>
          {item.currency} {item.quantity} × {item.unitPrice}
        </p>
      ))}
      {line ? (
        <LineGrid
          line={line}
          columns={[
            { id: "quantity", header: t(locale, "document.quantity") },
            { id: "unitPrice", header: t(locale, "document.unitPrice") },
            { id: "total", header: "Total" },
          ]}
          renderCell={(columnId, current) => {
            if (columnId === "quantity") return current.quantity;
            if (columnId === "unitPrice") return current.unitPrice;
            return current.total;
          }}
        />
      ) : null}
    </DocShell>
  );
}
