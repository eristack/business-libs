import { getTranslations } from "next-intl/server";
import { BrandLogo } from "@/components/brand-logo";
import { siteConfig } from "@/lib/site-config";

export async function SiteFooter() {
  const t = await getTranslations("footer");

  return (
    <footer className="mt-24 border-t border-border bg-surface">
      <div className="container-page flex flex-col items-center gap-6 py-10 sm:flex-row sm:justify-between">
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
      <div className="border-t border-border py-4 text-center text-xs text-muted">
        © {new Date().getFullYear()} {siteConfig.name}
      </div>
    </footer>
  );
}