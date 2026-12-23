"use client";

// The small drawings inside the parts. They only repeat what the generated code does.
import { ArrowUp, FileText, Mail, Paperclip, Table2 } from "lucide-react";
import { useTranslations } from "next-intl";
import { cn } from "@/lib/cn";

const mono = "type-data text-[11px] leading-4";

export function DocumentsDrawing() {
  const steps = ["draft", "submitted", "published"];
  return (
    <span className="block space-y-1.5">
      <span className={cn(mono, "flex justify-between gap-2")}>
        <span className="text-foreground">DOC-2026-0001</span>
        <span>39.98 USD</span>
      </span>
      <span className={cn(mono, "flex items-center gap-1")}>
        {steps.map((step, index) => (
          <span key={step} className="flex items-center gap-1">
            {index > 0 ? <span className="h-px w-2 bg-[var(--border-strong)]" /> : null}
            {step}
          </span>
        ))}
      </span>
    </span>
  );
}

export function LedgerDrawing() {
  const t = useTranslations("cliPicture.drawings");
  return (
    <span className={cn(mono, "grid grid-cols-[1fr_auto_auto] gap-x-3 gap-y-1")}>
      <span>1100</span>
      <span>{t("debit")}</span>
      <span className="text-foreground">39.98</span>
      <span>4000</span>
      <span>{t("credit")}</span>
      <span className="text-foreground">39.98</span>
    </span>
  );
}

const LAYERS = [
  { cost: "4.00", expires: "Mar" },
  { cost: "6.00", expires: "Feb" },
  { cost: "5.00", expires: "Apr" },
];
/** Which of the three receipts leaves first. The averages and the standard cost have no order. */
const FIRST_OUT: Record<string, number> = { fefo: 1, fifo: 0, hifo: 1, lifo: 2, lofo: 0 };

export function StockDrawing({ costing }: { costing: string }) {
  const t = useTranslations("cliPicture.drawings");
  const first = FIRST_OUT[costing];
  if (first === undefined) {
    return (
      <span className="block space-y-1.5">
        <span className={cn(mono, "block rounded-[4px] border border-[var(--border-strong)] px-1.5 text-foreground")}>
          30 × {costing === "standardCost" ? "4.50" : "5.00"}
        </span>
        <span className="block text-[11px] leading-4">
          {costing === "standardCost" ? t("standard") : t("average")}
        </span>
      </span>
    );
  }
  return (
    <span className="flex gap-1">
      {LAYERS.map((layer, index) => (
        <span
          key={layer.cost}
          className={cn(
            mono,
            "relative flex-1 rounded-[4px] border px-1 text-center",
            index === first ? "border-[var(--brand-primary)] text-foreground" : "border-[var(--border-strong)]",
          )}
        >
          <span className="block">{layer.cost}</span>
          <span className="flex items-center justify-center gap-0.5">
            {index === first ? (
              <>
                <ArrowUp className="size-3" /> {t("firstOut")}
              </>
            ) : costing === "fefo" ? (
              layer.expires
            ) : (
              `#${index + 1}`
            )}
          </span>
        </span>
      ))}
    </span>
  );
}

export function PaymentDrawing() {
  const t = useTranslations("cliPicture.drawings");
  return (
    <span className="block space-y-1.5">
      <span className="block h-1.5 rounded-full bg-[var(--border-strong)]">
        <span className="block h-full w-1/2 rounded-full bg-[#14b8a6]" />
      </span>
      <span className={cn(mono, "flex justify-between gap-2")}>
        <span>{t("paid")} 19.99</span>
        <span>{t("open")} 19.99</span>
      </span>
    </span>
  );
}

export function EmailDrawing() {
  const t = useTranslations("cliPicture.drawings");
  return (
    <span className="flex items-center gap-1.5 text-[11px]">
      {[1, 2, 3].map((id) => (
        <span key={id} className="grid h-6 w-7 place-items-center rounded-[4px] border border-[var(--border-strong)]">
          <Mail className="size-3.5" />
        </span>
      ))}
      <span>{t("queue")}</span>
    </span>
  );
}

export function FilesDrawing() {
  return (
    <span className={cn(mono, "flex flex-wrap gap-x-3 gap-y-1")}>
      <span className="flex items-center gap-1">
        <FileText className="size-3.5" /> .pdf
      </span>
      <span className="flex items-center gap-1">
        <Table2 className="size-3.5" /> .csv
      </span>
      <span className="flex items-center gap-1">
        <Paperclip className="size-3.5" /> .png
      </span>
    </span>
  );
}

/** The web app the CLI writes: a tab strip, a list and an open document. */
export function WindowDrawing({ host }: { host: string }) {
  const t = useTranslations("cliPicture.drawings");
  return (
    <span className="block overflow-hidden rounded-[8px] border border-[var(--border-strong)] bg-surface text-left">
      <span className={cn(mono, "flex items-center gap-1 border-b border-border px-2 py-1")}>
        <span className="mr-1 flex gap-1" aria-hidden>
          <span className="size-1.5 rounded-full bg-[var(--border-strong)]" />
          <span className="size-1.5 rounded-full bg-[var(--border-strong)]" />
          <span className="size-1.5 rounded-full bg-[var(--border-strong)]" />
        </span>
        <span className="truncate">{host}</span>
      </span>
      <span className="flex gap-1 border-b border-border px-2 pt-1.5 text-[11px] leading-4">
        {["tabDocuments", "tabDocument", "tabNew"].map((tab, index) => (
          <span
            key={tab}
            className={cn(
              "whitespace-nowrap rounded-t-[4px] border border-b-0 border-border px-1.5 py-0.5",
              index === 1 && "bg-surface-raised text-foreground",
            )}
          >
            {t(tab)}
          </span>
        ))}
      </span>
      <span className="block space-y-1 p-2">
        <span className={cn(mono, "flex justify-between")}>
          <span className="text-foreground">DOC-2026-0001</span>
          <span>draft</span>
        </span>
        {["2 × 19.99 USD", "1 × 15000.50 IDR"].map((line) => (
          <span key={line} className={cn(mono, "block border-t border-border pt-1")}>
            {line}
          </span>
        ))}
        <span className="mt-1 inline-block rounded-[4px] border border-[var(--brand-primary)] px-1.5 text-[11px] leading-4 text-foreground">
          {t("submit")}
        </span>
      </span>
    </span>
  );
}

export function TerminalDrawing({ host }: { host: string }) {
  return (
    <span className={cn(mono, "block overflow-hidden rounded-[8px] border border-border bg-[var(--specimen-bg)] p-2.5 text-left text-[var(--specimen-fg)]")}>
      <span className="block">$ curl -X POST https://{host}/documents \</span>
      <span className="block pl-3">-H &quot;Authorization: Bearer …&quot; \</span>
      <span className="block pl-3">-H &quot;Idempotency-Key: 7f3a…&quot;</span>
      <span className="mt-1.5 block">{'{ "number": "DOC-2026-0001", "status": "draft" }'}</span>
    </span>
  );
}
