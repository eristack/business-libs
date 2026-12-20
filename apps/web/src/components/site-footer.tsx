import { getTranslations } from "next-intl/server";
import { BrandLogo } from "@/components/brand-logo";
import { Link } from "@/i18n/navigation";
import { siteConfig } from "@/lib/site-config";

const FOOTER_NAV = [
  { key: "workWithUs", href: "/work-with-us" },
  { key: "community", href: "/community" },
  { key: "roadmap", href: "/roadmap" },
  { key: "merch", href: "/merch" },
] as const;

export async function SiteFooter() {
  const t = await getTranslations("footer");

  return (
    <footer className="mt-24 border-t border-border bg-surface">
      <div className="container-page flex flex-col items-center gap-8 py-10">
        <nav
          className="flex flex-wrap justify-center gap-x-6 gap-y-2"
          aria-label="Footer"
        >
          {FOOTER_NAV.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="text-sm text-muted transition-colors hover:text-foreground"
            >
              {t(item.key)}
            </Link>
          ))}
        </nav>
        <div className="flex flex-col items-center gap-6 sm:flex-row sm:justify-between sm:gap-12">
          <a
            href={siteConfig.erista}
            className="text-sm text-muted transition-colors hover:text-foreground"
            target="_blank"
            rel="noreferrer"
          >
            {t("builtByErista")}
          </a>
          <div className="flex items-center gap-4">
            <a
              href={siteConfig.github}
              className="inline-flex items-center gap-2 text-sm text-muted transition-colors hover:text-foreground"
              target="_blank"
              rel="noreferrer"
            >
              <BrandLogo icon="github" size={16} variant="brand" />
              {t("github")}
            </a>
            <a
              href={siteConfig.npmOrg}
              className="inline-flex items-center gap-2 text-sm text-muted transition-colors hover:text-foreground"
              target="_blank"
              rel="noreferrer"
            >
              <BrandLogo icon="npm" size={16} variant="brand" />
              {t("npm")}
            </a>
          </div>
        </div>
      </div>
      <div className="border-t border-border py-4 text-center text-xs text-muted">
        © {new Date().getFullYear()} {siteConfig.name}
      </div>
    </footer>
  );
}