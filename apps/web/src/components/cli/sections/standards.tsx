"use client";

import { explainId, renderExplainText } from "@eristack/cli";
import { useLocale, useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { packageBySlug } from "@/lib/site-data";
import { useCli } from "../cli-context";
import { SectionShell, SectionWait } from "./shell";

function docsSlug(specifier: string): string | null {
  const slug = specifier.replace(/^@eristack\//, "").split("/")[0];
  if (!slug) return null;
  const pkg = packageBySlug(slug);
  return pkg && pkg.docPages.length > 0 ? slug : null;
}

export function Standards() {
  const t = useTranslations("cliMore.standards");
  const locale = useLocale();
  const { app, rules } = useCli();
  const english = locale === "id" ? "en" : undefined;

  return (
    <SectionShell title={t("title")} lede={t("lede")}>
      {!app ? (
        <SectionWait />
      ) : (
        <ul className="divide-y divide-border rounded-[var(--radius-card)] border border-border">
          {rules.standards.standards.map((entry) => {
            const explained = explainId(entry.id, rules.decisions, rules.standards);
            return (
              <li key={entry.id}>
                <details className="group px-4 py-3">
                  <summary className="cursor-pointer text-[13px] text-foreground">
                    <span className="inline-grid w-[calc(100%-1.25rem)] gap-x-4 align-top sm:grid-cols-[13rem_minmax(0,1fr)]" lang={english}>
                      <span>{entry.title}</span>
                      <span className="truncate text-muted group-open:invisible">{entry.rule}</span>
                    </span>
                  </summary>
                  <div className="mt-3 space-y-3 text-[13px] leading-relaxed">
                    <p className="text-foreground" lang={english}>
                      {entry.rule}
                    </p>
                    <p className="text-muted">
                      {t("enforced")}{" "}
                      <span className="type-data text-foreground" lang="en">
                        {entry.enforcedBy}
                      </span>
                    </p>
                    <div>
                      <p className="text-xs text-muted">{t("packages")}</p>
                      {entry.packages.length === 0 ? (
                        <p className="text-muted">{t("none")}</p>
                      ) : (
                        <ul className="mt-1 flex flex-wrap gap-x-3 gap-y-1">
                          {entry.packages.map((specifier) => {
                            const slug = docsSlug(specifier);
                            return (
                              <li key={specifier} className="type-data">
                                {slug ? (
                                  <Link
                                    href={`/docs/${slug}`}
                                    className="text-[var(--accent-text)] hover:underline"
                                  >
                                    {specifier}
                                  </Link>
                                ) : (
                                  <span className="text-foreground">{specifier}</span>
                                )}
                              </li>
                            );
                          })}
                        </ul>
                      )}
                    </div>
                    <div>
                      <p className="text-xs text-muted">{t("explain")}</p>
                      <pre
                        className="type-data mt-1 overflow-x-auto whitespace-pre-wrap text-[13px] text-foreground"
                        lang="en"
                      >
                        {renderExplainText(explained).trimEnd()}
                      </pre>
                    </div>
                  </div>
                </details>
              </li>
            );
          })}
        </ul>
      )}
    </SectionShell>
  );
}
