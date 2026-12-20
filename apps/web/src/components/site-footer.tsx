import { getTranslations } from "next-intl/server";
import { Container } from "@/components/ui/container";
import { Link } from "@/i18n/navigation";
import { siteConfig } from "@/lib/site-config";

const COLUMNS = [
  {
    labelKey: "columns.product" as const,
    links: [
      { key: "docs" as const, href: "/docs" },
      { key: "agents" as const, href: "/agents" },
      { key: "roadmap" as const, href: "/roadmap" },
    ],
  },
  {
    labelKey: "columns.company" as const,
    links: [
      { key: "philosophy" as const, href: "/philosophy" },
      { key: "blog" as const, href: "/blog" },
      { key: "community" as const, href: "/community" },
      { key: "workWithUs" as const, href: "/work-with-us" },
    ],
  },
  {
    labelKey: "columns.openSource" as const,
    links: [
      { key: "github" as const, href: siteConfig.github, external: true },
      { key: "npm" as const, href: siteConfig.npmOrg, external: true },
      {
        key: "contributing" as const,
        href: `${siteConfig.github}/blob/main/CONTRIBUTING.md`,
        external: true,
      },
    ],
  },
  {
    labelKey: "columns.misc" as const,
    links: [
      { key: "merch" as const, href: "/merch" },
      { key: "llmsTxt" as const, href: "/llms.txt", external: true },
      { key: "rss" as const, href: "/feed.xml", external: true },
    ],
  },
] as const;

export async function SiteFooter() {
  const t = await getTranslations("footer");
  const tCommon = await getTranslations("common");

  return (
    <footer className="mt-24 border-t border-rule pt-14 pb-8">
      <Container>
        <p
          className="pointer-events-none mb-10 font-serif text-[12vw] leading-none italic text-foreground/10 select-none"
          aria-hidden
        >
          {tCommon("siteName")}
        </p>

        <div className="grid grid-cols-2 gap-8 sm:grid-cols-4">
          {COLUMNS.map((column) => (
            <div key={column.labelKey}>
              <p className="type-label mb-3">{t(column.labelKey)}</p>
              <ul className="flex flex-col gap-2">
                {column.links.map((link) => (
                  <li key={link.key}>
                    {"external" in link && link.external ? (
                      <a
                        href={link.href}
                        className="text-sm text-muted no-underline transition-colors duration-120 hover:text-foreground hover:underline hover:underline-offset-2"
                        target="_blank"
                        rel="noreferrer"
                      >
                        {t(link.key)}
                      </a>
                    ) : (
                      <Link
                        href={link.href}
                        className="text-sm text-muted no-underline transition-colors duration-120 hover:text-foreground hover:underline hover:underline-offset-2"
                      >
                        {t(link.key)}
                      </Link>
                    )}
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        <hr className="rule-strong mt-12 mb-6" role="presentation" />

        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <a
            href={siteConfig.erista}
            className="type-label normal-case text-muted no-underline hover:text-foreground"
            target="_blank"
            rel="noreferrer"
          >
            {t("builtByErista")}
          </a>
          <p className="type-data text-muted">
            © {new Date().getFullYear()} {tCommon("siteName")}
          </p>
        </div>
      </Container>
    </footer>
  );
}