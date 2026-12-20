import { getTranslations } from "next-intl/server";
import { Container } from "@/components/ui/container";
import { siteData } from "@/lib/site-data";

export async function HomeProofStrip() {
  const t = await getTranslations("home.proof");
  const { packages, subpaths, docPages, skills } = siteData.stats;

  const items = [
    { value: packages, label: t("packages") },
    { value: subpaths, label: t("entryPoints") },
    { value: docPages, label: t("docPages") },
    { value: skills, label: t("skills") },
  ] as const;

  return (
    <section className="border-b border-border bg-surface-raised/50 py-10 sm:py-12">
      <Container>
        <dl className="grid grid-cols-2 gap-8 lg:grid-cols-4">
          {items.map((item) => (
            <div key={item.label}>
              <dt className="font-mono text-3xl font-semibold tabular-nums text-primary sm:text-4xl">
                {item.value}
              </dt>
              <dd className="mt-1 text-sm text-muted-foreground">{item.label}</dd>
            </div>
          ))}
        </dl>
        <p className="mt-8 text-xs text-muted-foreground">{t("footnote")}</p>
      </Container>
    </section>
  );
}