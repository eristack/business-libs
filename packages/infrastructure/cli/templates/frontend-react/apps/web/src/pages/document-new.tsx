import { DocActionBar, DocHeader, DocShell } from "@eristack/ui/doc-shell";
import { FormField, MoneyInput } from "@eristack/ui/form-ui";
import { LineGrid, useLineGridRecalc } from "@eristack/ui/line-grid";
import { Can } from "@eristack/ui/policy-ui";
import { useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { apiPostIdempotent } from "../api.js";
import { localeTag, t, type AppLocale } from "../i18n.js";
import { canonicalDecimalDraft, canonicalMoneyAmount } from "../locale-decimal.js";
import type { DocumentDetail } from "../schema.js";

export function DocumentNewPage({ locale }: { locale: AppLocale }) {
  const navigate = useNavigate();
  const [currency, setCurrency] = useState("USD");
  const [customerId, setCustomerId] = useState("walk-in");
  const [quantity, setQuantity] = useState("1");
  const [unitPrice, setUnitPrice] = useState("0");
  const [error, setError] = useState<string | null>(null);
  const tag = localeTag(locale);
  const { line, applyPatch } = useLineGridRecalc({
    truth: "quantity+unitPrice",
    currency,
    quantity: canonicalDecimalDraft(quantity, tag) || "1",
    unitPrice: canonicalMoneyAmount(unitPrice || "0", currency, tag) || "0",
  });

  async function onCreate() {
    setError(null);
    try {
      const created = await apiPostIdempotent<DocumentDetail>("/documents", {
        currency,
        customerId,
        lines: [
          {
            currency,
            quantity: canonicalDecimalDraft(quantity, tag),
            unitPrice: canonicalMoneyAmount(unitPrice, currency, tag),
          },
        ],
      });
      await navigate({ to: "/documents/$id", params: { id: created.id } });
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Create failed");
    }
  }

  return (
    <DocShell
      header={<DocHeader title={t(locale, "document.new")} />}
      actions={
        <DocActionBar
          trailing={
            <Can permission="documents.write" allowed>
              <button type="button" onClick={() => void onCreate()}>
                {t(locale, "document.create")}
              </button>
            </Can>
          }
        />
      }
    >
      <FormField label={t(locale, "document.customer")}>
        <input
          aria-label={t(locale, "document.customer")}
          value={customerId}
          onChange={(event) => setCustomerId(event.target.value)}
        />
      </FormField>
      <FormField label={t(locale, "document.currency")}>
        <input
          aria-label={t(locale, "document.currency")}
          value={currency}
          onChange={(event) => setCurrency(event.target.value)}
        />
      </FormField>
      <LineGrid
        line={line}
        columns={[
          { id: "quantity", header: t(locale, "document.quantity") },
          { id: "unitPrice", header: t(locale, "document.unitPrice") },
          { id: "total", header: "Total" },
        ]}
        renderCell={(id, current) => {
          if (id === "quantity") {
            return (
              <input
                aria-label={t(locale, "document.quantity")}
                inputMode="decimal"
                value={quantity}
                onChange={(event) => {
                  const next = canonicalDecimalDraft(event.target.value, tag);
                  setQuantity(next || event.target.value);
                  if (next) applyPatch({ quantity: next });
                }}
              />
            );
          }
          if (id === "unitPrice") {
            return (
              <MoneyInput
                aria-label={t(locale, "document.unitPrice")}
                amount={unitPrice}
                currency={currency}
                onAmountChange={(next) => {
                  const canonical = canonicalDecimalDraft(next, tag);
                  setUnitPrice(canonical || next);
                  if (canonical) {
                    applyPatch({
                      unitPrice: canonicalMoneyAmount(canonical, currency, tag),
                    });
                  }
                }}
              />
            );
          }
          return current.total;
        }}
      />
      {error ? <p role="alert">{error}</p> : null}
    </DocShell>
  );
}
